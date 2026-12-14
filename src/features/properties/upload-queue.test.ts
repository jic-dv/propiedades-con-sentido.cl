import {
  BATCH_SIZE,
  RetryableError,
  memoryStore,
  runUploadQueue,
  type QueueDeps,
  type QueueItem,
} from "./upload-queue";

const P = "p1";
const U = "u1";

const item = (n: number): QueueItem => ({
  id: `f${n}`,
  userId: U,
  propertyId: P,
  name: `foto-${n}.jpg`,
  file: new Blob(["x"]),
  type: "image/jpeg",
  addedAt: n,
});

/** Servidor y almacenamiento de mentira que recuerdan lo que reciben. */
async function setup(count: number, over: Partial<QueueDeps> = {}) {
  const store = memoryStore();
  const items = Array.from({ length: count }, (_, i) => item(i + 1));
  for (const i of items) await store.put(i);
  const saved: string[] = [];
  const states: string[] = [];
  let ticket = 0;
  const deps: QueueDeps = {
    store,
    compress: async () => ({
      large: new Blob(["large"]),
      thumb: new Blob(["t"]),
      width: 1600,
      height: 1200,
    }),
    requestTickets: async (files) => ({
      ok: true,
      tickets: files.map(() => {
        ticket += 1;
        return { imageId: `img${ticket}`, urls: { large: `l${ticket}`, thumb: `t${ticket}` } };
      }),
    }),
    put: async () => {},
    confirm: async (images) => {
      saved.push(...images.map((i) => i.imageId));
      return { ok: true, saved: images.length };
    },
    onState: (id, state) => void states.push(`${id}:${state}`),
    onSaved: () => {},
    wait: async () => {},
    ...over,
  };
  return { store, items, deps, saved, states };
}

const left = async (s: ReturnType<typeof memoryStore>) => (await s.all(U, P)).length;

describe("cola de subida de fotos", () => {
  it.each([1, 5, 10, 20, 29, 30])("sube %i fotos en lotes y vacia la cola", async (count) => {
    const confirm = jest.fn<ReturnType<QueueDeps["confirm"]>, Parameters<QueueDeps["confirm"]>>(
      async (images) => ({
        ok: true,
        saved: images.length,
      }),
    );
    const { store, items, deps } = await setup(count, { confirm });
    const result = await runUploadQueue(items, deps);
    expect(result).toMatchObject({ saved: count, pending: 0, offline: false, rejected: [] });
    expect(confirm).toHaveBeenCalledTimes(Math.ceil(count / BATCH_SIZE));
    expect(await left(store)).toBe(0);
  });

  it("reintenta un fallo pasajero de subida sin perder la foto", async () => {
    let failures = 2;
    const { store, items, deps } = await setup(5, {
      put: async () => {
        if (failures-- > 0) throw new Error("red");
      },
    });
    const result = await runUploadQueue(items, deps);
    expect(result.saved).toBe(5);
    expect(await left(store)).toBe(0);
  });

  it("si una foto no sube nunca, las demas se guardan y esa queda pendiente", async () => {
    const { store, items, deps } = await setup(8, {
      put: async (url) => {
        if (url === "l2") throw new Error("siempre falla");
      },
    });
    const result = await runUploadQueue(items, deps);
    expect(result).toMatchObject({ saved: 7, pending: 1 });
    expect((await store.all(U, P)).map((i) => i.id)).toEqual(["f2"]);
  });

  it("al cortarse la red a mitad no se pierde nada y al reanudar termina", async () => {
    let calls = 0;
    const base = await setup(30);
    const result = await runUploadQueue(base.items, {
      ...base.deps,
      requestTickets: async (files) => {
        calls += 1;
        if (calls > 3) throw new TypeError("Failed to fetch");
        return base.deps.requestTickets(files);
      },
    });
    expect(result).toMatchObject({ saved: 9, pending: 21, offline: true });
    expect(await left(base.store)).toBe(21);

    const second = await runUploadQueue(await base.store.all(U, P), base.deps);
    expect(second).toMatchObject({ saved: 21, pending: 0 });
    expect(await left(base.store)).toBe(0);
  });

  it("si se pierde la respuesta al registrar, no vuelve a subir los archivos: solo confirma", async () => {
    let fail = true;
    const put = jest.fn(async () => {});
    const base = await setup(3, { put });
    const confirm: QueueDeps["confirm"] = async (images) => {
      if (fail) throw new TypeError("Failed to fetch");
      return base.deps.confirm(images);
    };
    const first = await runUploadQueue(base.items, { ...base.deps, confirm });
    expect(first.offline).toBe(true);
    expect(put).toHaveBeenCalledTimes(6);

    fail = false;
    const second = await runUploadQueue(await base.store.all(U, P), { ...base.deps, confirm });
    expect(second.saved).toBe(3);
    expect(put).toHaveBeenCalledTimes(6);
    expect(base.saved).toEqual(["img1", "img2", "img3"]);
  });

  it("si no se puede bajar el logo, la foto se conserva: nunca se sube sin la marca pedida", async () => {
    const put = jest.fn(async () => {});
    const { store, items, deps } = await setup(2, {
      put,
      compress: async () => {
        throw new RetryableError("Sin logo");
      },
    });
    const result = await runUploadQueue(items, deps);
    expect(result).toMatchObject({ saved: 0, pending: 2, rejected: [] });
    expect(put).not.toHaveBeenCalled();
    expect(await left(store)).toBe(2);
  });

  it("una foto ilegible se descarta y avisa, sin detener las demas", async () => {
    const { store, items, deps } = await setup(5, {
      compress: async (i) => {
        if (i.id === "f3") throw new Error("Formato no admitido");
        return { large: new Blob(["l"]), thumb: new Blob(["t"]), width: 10, height: 10 };
      },
    });
    const result = await runUploadQueue(items, deps);
    expect(result.saved).toBe(4);
    expect(result.rejected).toEqual([{ name: "foto-3.jpg", message: "Formato no admitido" }]);
    expect(await left(store)).toBe(0);
  });

  it("si el servidor no admite mas fotos, las conserva y lo dice", async () => {
    const { store, items, deps } = await setup(5, {
      requestTickets: async () => ({ ok: false, message: "Límite de fotos" }),
    });
    const result = await runUploadQueue(items, deps);
    expect(result).toMatchObject({ saved: 0, pending: 5, message: "Límite de fotos" });
    expect(await left(store)).toBe(5);
  });

  it("sin conexion no intenta nada", async () => {
    const requestTickets = jest.fn<
      ReturnType<QueueDeps["requestTickets"]>,
      Parameters<QueueDeps["requestTickets"]>
    >();
    const { items, deps } = await setup(4, { requestTickets, isOnline: () => false });
    const result = await runUploadQueue(items, deps);
    expect(result).toMatchObject({ offline: true, pending: 4 });
    expect(requestTickets).not.toHaveBeenCalled();
  });

  it("respeta el orden en que se eligieron", async () => {
    const { items, deps } = await setup(7);
    const names: string[] = [];
    await runUploadQueue([...items].reverse(), {
      ...deps,
      compress: async (i) => {
        names.push(i.id);
        return deps.compress(i);
      },
    });
    expect(names).toEqual(items.map((i) => i.id));
  });
});
