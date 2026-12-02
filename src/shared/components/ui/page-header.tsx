export default function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-ink text-3xl leading-tight tracking-tight sm:text-4xl">
          {title}
        </h1>
        <span
          aria-hidden="true"
          className="from-brand-blue via-brand-green to-brand-pink h-[3px] w-14 rounded-full bg-gradient-to-r"
        />
        {description ? <p className="text-muted mt-1 max-w-prose">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
