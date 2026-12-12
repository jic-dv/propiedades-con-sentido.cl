
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "alliance_requests": {
                  Row: {
                    "brokerage": string,"consent_version": string | null,"created_at": string,"email": string,"first_name": string,"id": string,"interest": string,"last_name": string,"phone": string,"proposal_type": string,"read_at": string | null,"reason": string,"role": string,"social_links": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "brokerage": string,"consent_version"?: string | null,"created_at"?: string,"email": string,"first_name": string,"id"?: string,"interest": string,"last_name": string,"phone": string,"proposal_type": string,"read_at"?: string | null,"reason": string,"role": string,"social_links": (string)[]
                  }
                  Update: {
                    "brokerage"?: string,"consent_version"?: string | null,"created_at"?: string,"email"?: string,"first_name"?: string,"id"?: string,"interest"?: string,"last_name"?: string,"phone"?: string,"proposal_type"?: string,"read_at"?: string | null,"reason"?: string,"role"?: string,"social_links"?: (string)[]
                  }
                  Relationships: [
                    
                  ]
                },"chatbot_leads": {
                  Row: {
                    "broker_id": string | null,"broker_name": string | null,"channel": string,"consent_version": string | null,"created_at": string,"first_name": string,"id": string,"last_name": string,"message": string | null,"phone": string,"property_id": string | null,"property_title": string | null,"read_at": string | null,"topic": string
                  }
                  ComputedFields: never
                  Insert: {
                    "broker_id"?: string | null,"broker_name"?: string | null,"channel": string,"consent_version"?: string | null,"created_at"?: string,"first_name": string,"id"?: string,"last_name": string,"message"?: string | null,"phone": string,"property_id"?: string | null,"property_title"?: string | null,"read_at"?: string | null,"topic": string
                  }
                  Update: {
                    "broker_id"?: string | null,"broker_name"?: string | null,"channel"?: string,"consent_version"?: string | null,"created_at"?: string,"first_name"?: string,"id"?: string,"last_name"?: string,"message"?: string | null,"phone"?: string,"property_id"?: string | null,"property_title"?: string | null,"read_at"?: string | null,"topic"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chatbot_leads_broker_id_fkey"
      columns: ["broker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chatbot_leads_broker_id_fkey"
      columns: ["broker_id"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chatbot_leads_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"clients": {
                  Row: {
                    "consent_at": string | null,"consent_version": string | null,"created_at": string,"deleted_at": string | null,"email": string | null,"first_name": string,"id": string,"last_name": string | null,"message": string | null,"notes": string | null,"owner_id": string,"phone": string | null,"property_id": string | null,"read_at": string | null,"source": Database["public"]['Enums']["client_source"],"status": Database["public"]['Enums']["client_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_at"?: string | null,"consent_version"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email"?: string | null,"first_name": string,"id"?: string,"last_name"?: string | null,"message"?: string | null,"notes"?: string | null,"owner_id": string,"phone"?: string | null,"property_id"?: string | null,"read_at"?: string | null,"source"?: Database["public"]['Enums']["client_source"],"status"?: Database["public"]['Enums']["client_status"],"updated_at"?: string
                  }
                  Update: {
                    "consent_at"?: string | null,"consent_version"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email"?: string | null,"first_name"?: string,"id"?: string,"last_name"?: string | null,"message"?: string | null,"notes"?: string | null,"owner_id"?: string,"phone"?: string | null,"property_id"?: string | null,"read_at"?: string | null,"source"?: Database["public"]['Enums']["client_source"],"status"?: Database["public"]['Enums']["client_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clients_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clients_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clients_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"cms_sections": {
                  Row: {
                    "content": NonNullable<Json>,"id": string,"is_published": boolean,"locale": string,"page_key": string,"section_key": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: NonNullable<Json>,"id"?: string,"is_published"?: boolean,"locale"?: string,"page_key": string,"section_key": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "content"?: NonNullable<Json>,"id"?: string,"is_published"?: boolean,"locale"?: string,"page_key"?: string,"section_key"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "cms_sections_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cms_sections_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    }
                  ]
                },"communes": {
                  Row: {
                    "id": number,"name": string,"region_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id": number,"name": string,"region_id": number
                  }
                  Update: {
                    "id"?: number,"name"?: string,"region_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "communes_region_id_fkey"
      columns: ["region_id"]
isOneToOne: false
      referencedRelation: "regions"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_attempts": {
                  Row: {
                    "created_at": string,"id": number,"key_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"key_hash": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"key_hash"?: string
                  }
                  Relationships: [
                    
                  ]
                },"contact_requests": {
                  Row: {
                    "consent_version": string | null,"created_at": string,"email": string,"id": string,"message": string,"name": string,"phone": string | null,"read_at": string | null,"terms_accepted": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_version"?: string | null,"created_at"?: string,"email": string,"id"?: string,"message": string,"name": string,"phone"?: string | null,"read_at"?: string | null,"terms_accepted": boolean
                  }
                  Update: {
                    "consent_version"?: string | null,"created_at"?: string,"email"?: string,"id"?: string,"message"?: string,"name"?: string,"phone"?: string | null,"read_at"?: string | null,"terms_accepted"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"drive_files": {
                  Row: {
                    "created_at": string,"ext": string | null,"folder_id": string | null,"id": string,"name": string,"owner_id": string | null,"owner_name": string,"section": Database["public"]['Enums']["drive_section"],"size_bytes": number | null,"storage_key": string | null,"updated_at": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"ext"?: string | null,"folder_id"?: string | null,"id"?: string,"name": string,"owner_id"?: string | null,"owner_name": string,"section": Database["public"]['Enums']["drive_section"],"size_bytes"?: number | null,"storage_key"?: string | null,"updated_at"?: string,"url"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"ext"?: string | null,"folder_id"?: string | null,"id"?: string,"name"?: string,"owner_id"?: string | null,"owner_name"?: string,"section"?: Database["public"]['Enums']["drive_section"],"size_bytes"?: number | null,"storage_key"?: string | null,"updated_at"?: string,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "drive_files_folder_id_fkey"
      columns: ["folder_id"]
isOneToOne: false
      referencedRelation: "drive_folders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "drive_files_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "drive_files_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    }
                  ]
                },"drive_folders": {
                  Row: {
                    "color": string,"created_at": string,"id": string,"name": string,"owner_id": string | null,"owner_name": string,"parent_id": string | null,"section": Database["public"]['Enums']["drive_section"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string,"created_at"?: string,"id"?: string,"name": string,"owner_id"?: string | null,"owner_name": string,"parent_id"?: string | null,"section": Database["public"]['Enums']["drive_section"],"updated_at"?: string
                  }
                  Update: {
                    "color"?: string,"created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string | null,"owner_name"?: string,"parent_id"?: string | null,"section"?: Database["public"]['Enums']["drive_section"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "drive_folders_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "drive_folders_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "drive_folders_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "drive_folders"
      referencedColumns: ["id"]
    }
                  ]
                },"permissions": {
                  Row: {
                    "description": string,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"key": string
                  }
                  Update: {
                    "description"?: string,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "avatar_key": string | null,"created_at": string,"email": string,"first_name": string,"id": string,"last_name": string,"phone": string | null,"role_id": string,"status": Database["public"]['Enums']["profile_status"],"team_code": string | null,"team_communes": (string)[],"team_email": string | null,"team_form": boolean,"team_photo_key": string | null,"team_position": number,"team_title": string | null,"team_verified_at": string | null,"terms_accepted_at": string | null,"terms_version": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_key"?: string | null,"created_at"?: string,"email": string,"first_name": string,"id": string,"last_name": string,"phone"?: string | null,"role_id": string,"status"?: Database["public"]['Enums']["profile_status"],"team_code"?: string | null,"team_communes"?: (string)[],"team_email"?: string | null,"team_form"?: boolean,"team_photo_key"?: string | null,"team_position"?: number,"team_title"?: string | null,"team_verified_at"?: string | null,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_key"?: string | null,"created_at"?: string,"email"?: string,"first_name"?: string,"id"?: string,"last_name"?: string,"phone"?: string | null,"role_id"?: string,"status"?: Database["public"]['Enums']["profile_status"],"team_code"?: string | null,"team_communes"?: (string)[],"team_email"?: string | null,"team_form"?: boolean,"team_photo_key"?: string | null,"team_position"?: number,"team_title"?: string | null,"team_verified_at"?: string | null,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    }
                  ]
                },"properties": {
                  Row: {
                    "address": string | null,"address_letter": string | null,"address_number": string | null,"admin_fee_pct": number | null,"attributes": NonNullable<Json>,"available_from": string | null,"available_to": string | null,"bathrooms": number | null,"bedrooms": number | null,"built_area_m2": number | null,"cadastral_roll": string | null,"characteristics": NonNullable<Json>,"common_expenses": number | null,"common_expenses_currency": Database["public"]['Enums']["price_currency"],"commune_id": number | null,"cowork": boolean,"created_at": string,"currency": Database["public"]['Enums']["price_currency"],"customer_id": string | null,"deleted_at": string | null,"description": string,"exclusive": boolean,"features": NonNullable<Json>,"floors": number | null,"highlighted": boolean,"id": string,"land_area_m2": number | null,"latitude": number | null,"location_reference": string | null,"longitude": number | null,"observations": string | null,"operation": Database["public"]['Enums']["property_operation"],"orientation": string | null,"owner_id": string,"parking_spots": number | null,"price": number,"published_at": string | null,"slug": string,"status": Database["public"]['Enums']["property_status"],"storage_units": number | null,"title": string,"type": Database["public"]['Enums']["property_type"],"updated_at": string,"year_built": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"address_letter"?: string | null,"address_number"?: string | null,"admin_fee_pct"?: number | null,"attributes"?: NonNullable<Json>,"available_from"?: string | null,"available_to"?: string | null,"bathrooms"?: number | null,"bedrooms"?: number | null,"built_area_m2"?: number | null,"cadastral_roll"?: string | null,"characteristics"?: NonNullable<Json>,"common_expenses"?: number | null,"common_expenses_currency"?: Database["public"]['Enums']["price_currency"],"commune_id"?: number | null,"cowork"?: boolean,"created_at"?: string,"currency"?: Database["public"]['Enums']["price_currency"],"customer_id"?: string | null,"deleted_at"?: string | null,"description"?: string,"exclusive"?: boolean,"features"?: NonNullable<Json>,"floors"?: number | null,"highlighted"?: boolean,"id"?: string,"land_area_m2"?: number | null,"latitude"?: number | null,"location_reference"?: string | null,"longitude"?: number | null,"observations"?: string | null,"operation": Database["public"]['Enums']["property_operation"],"orientation"?: string | null,"owner_id": string,"parking_spots"?: number | null,"price": number,"published_at"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["property_status"],"storage_units"?: number | null,"title": string,"type": Database["public"]['Enums']["property_type"],"updated_at"?: string,"year_built"?: number | null
                  }
                  Update: {
                    "address"?: string | null,"address_letter"?: string | null,"address_number"?: string | null,"admin_fee_pct"?: number | null,"attributes"?: NonNullable<Json>,"available_from"?: string | null,"available_to"?: string | null,"bathrooms"?: number | null,"bedrooms"?: number | null,"built_area_m2"?: number | null,"cadastral_roll"?: string | null,"characteristics"?: NonNullable<Json>,"common_expenses"?: number | null,"common_expenses_currency"?: Database["public"]['Enums']["price_currency"],"commune_id"?: number | null,"cowork"?: boolean,"created_at"?: string,"currency"?: Database["public"]['Enums']["price_currency"],"customer_id"?: string | null,"deleted_at"?: string | null,"description"?: string,"exclusive"?: boolean,"features"?: NonNullable<Json>,"floors"?: number | null,"highlighted"?: boolean,"id"?: string,"land_area_m2"?: number | null,"latitude"?: number | null,"location_reference"?: string | null,"longitude"?: number | null,"observations"?: string | null,"operation"?: Database["public"]['Enums']["property_operation"],"orientation"?: string | null,"owner_id"?: string,"parking_spots"?: number | null,"price"?: number,"published_at"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["property_status"],"storage_units"?: number | null,"title"?: string,"type"?: Database["public"]['Enums']["property_type"],"updated_at"?: string,"year_built"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "properties_commune_id_fkey"
      columns: ["commune_id"]
isOneToOne: false
      referencedRelation: "communes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "properties_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "properties_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "properties_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    }
                  ]
                },"property_images": {
                  Row: {
                    "alt": string | null,"created_at": string,"height": number | null,"id": string,"position": number,"property_id": string,"storage_key": string,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string | null,"created_at"?: string,"height"?: number | null,"id"?: string,"position": number,"property_id": string,"storage_key": string,"width"?: number | null
                  }
                  Update: {
                    "alt"?: string | null,"created_at"?: string,"height"?: number | null,"id"?: string,"position"?: number,"property_id"?: string,"storage_key"?: string,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "property_images_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"property_private": {
                  Row: {
                    "data": NonNullable<Json>,"property_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "data"?: NonNullable<Json>,"property_id": string
                  }
                  Update: {
                    "data"?: NonNullable<Json>,"property_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "property_private_property_id_fkey"
      columns: ["property_id"]
isOneToOne: true
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"regions": {
                  Row: {
                    "id": number,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": number,"name": string
                  }
                  Update: {
                    "id"?: number,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"role_permissions": {
                  Row: {
                    "permission_key": string,"role_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "permission_key": string,"role_id": string
                  }
                  Update: {
                    "permission_key"?: string,"role_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "role_permissions_permission_key_fkey"
      columns: ["permission_key"]
isOneToOne: false
      referencedRelation: "permissions"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "role_permissions_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    }
                  ]
                },"roles": {
                  Row: {
                    "created_at": string,"id": string,"is_system": boolean,"key": string,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_system"?: boolean,"key": string,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_system"?: boolean,"key"?: string,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"support_messages": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"ticket_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body": string,"created_at"?: string,"id"?: string,"ticket_id": string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"ticket_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_messages_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_messages_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_messages_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: false
      referencedRelation: "support_tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"support_tickets": {
                  Row: {
                    "author_id": string,"created_at": string,"id": string,"status": Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"created_at"?: string,"id"?: string,"status"?: Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"created_at"?: string,"id"?: string,"status"?: Database["public"]['Enums']["ticket_status"],"subject"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_tickets_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_tickets_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    }
                  ]
                },"visit_orders": {
                  Row: {
                    "client_email": string | null,"client_id": string | null,"client_name": string,"client_phone": string | null,"code": string,"created_at": string,"created_by": string,"executive_id": string,"id": string,"meeting_note": string | null,"number": number,"property_id": string,"valid_until": string,"visit_date": string,"visit_time": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "client_email"?: string | null,"client_id"?: string | null,"client_name": string,"client_phone"?: string | null,"code"?: string,"created_at"?: string,"created_by"?: string,"executive_id": string,"id"?: string,"meeting_note"?: string | null,"number"?: number,"property_id": string,"valid_until": string,"visit_date": string,"visit_time"?: string | null
                  }
                  Update: {
                    "client_email"?: string | null,"client_id"?: string | null,"client_name"?: string,"client_phone"?: string | null,"code"?: string,"created_at"?: string,"created_by"?: string,"executive_id"?: string,"id"?: string,"meeting_note"?: string | null,"number"?: number,"property_id"?: string,"valid_until"?: string,"visit_date"?: string,"visit_time"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "visit_orders_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visit_orders_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visit_orders_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visit_orders_executive_id_fkey"
      columns: ["executive_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visit_orders_executive_id_fkey"
      columns: ["executive_id"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visit_orders_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                },"visit_requests": {
                  Row: {
                    "consent_at": string,"consent_version": string,"created_at": string,"email": string,"id": string,"message": string | null,"name": string,"owner_id": string,"phone": string,"property_id": string | null,"property_title": string,"read_at": string | null,"slot_id": string,"status": Database["public"]['Enums']["visit_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_at"?: string,"consent_version": string,"created_at"?: string,"email": string,"id"?: string,"message"?: string | null,"name": string,"owner_id": string,"phone": string,"property_id"?: string | null,"property_title": string,"read_at"?: string | null,"slot_id": string,"status"?: Database["public"]['Enums']["visit_status"],"updated_at"?: string
                  }
                  Update: {
                    "consent_at"?: string,"consent_version"?: string,"created_at"?: string,"email"?: string,"id"?: string,"message"?: string | null,"name"?: string,"owner_id"?: string,"phone"?: string,"property_id"?: string | null,"property_title"?: string,"read_at"?: string | null,"slot_id"?: string,"status"?: Database["public"]['Enums']["visit_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "visit_requests_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visit_requests_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visit_requests_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visit_requests_slot_id_fkey"
      columns: ["slot_id"]
isOneToOne: false
      referencedRelation: "visit_slots"
      referencedColumns: ["id"]
    }
                  ]
                },"visit_slots": {
                  Row: {
                    "created_at": string,"ends_at": string,"id": string,"owner_id": string,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"ends_at": string,"id"?: string,"owner_id": string,"starts_at": string
                  }
                  Update: {
                    "created_at"?: string,"ends_at"?: string,"id"?: string,"owner_id"?: string,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "visit_slots_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "visit_slots_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    }
                  ]
                },"whatsapp_leads": {
                  Row: {
                    "broker_id": string | null,"broker_name": string | null,"consent_version": string | null,"created_at": string,"first_name": string,"id": string,"last_name": string,"phone": string,"property_id": string | null,"property_title": string | null,"read_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "broker_id"?: string | null,"broker_name"?: string | null,"consent_version"?: string | null,"created_at"?: string,"first_name": string,"id"?: string,"last_name": string,"phone": string,"property_id"?: string | null,"property_title"?: string | null,"read_at"?: string | null
                  }
                  Update: {
                    "broker_id"?: string | null,"broker_name"?: string | null,"consent_version"?: string | null,"created_at"?: string,"first_name"?: string,"id"?: string,"last_name"?: string,"phone"?: string,"property_id"?: string | null,"property_title"?: string | null,"read_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "whatsapp_leads_broker_id_fkey"
      columns: ["broker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "whatsapp_leads_broker_id_fkey"
      columns: ["broker_id"]
isOneToOne: false
      referencedRelation: "public_brokers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "whatsapp_leads_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "public_brokers": {
                  Row: {
                    "avatar_key": string | null,"first_name": string,"id": string,"last_name": string
                  }
                  ComputedFields: never
                  Insert: {
                           "avatar_key"?: string | null,"first_name"?: string | null,"id"?: string | null,"last_name"?: string | null
                         }
                        Update: {
                           "avatar_key"?: string | null,"first_name"?: string | null,"id"?: string | null,"last_name"?: string | null
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "create_support_ticket":
{ Args: { "p_body": string,"p_subject": string }; Returns: string
                           },
"register_contact_attempt":
{ Args: { "p_key_hash": string,"p_limit": number,"p_window": string }; Returns: boolean
                           },
"reorder_property_images":
{ Args: { "p_ids": (string)[],"p_property_id": string }; Returns: undefined
                           },
"set_role_permissions":
{ Args: { "p_keys": (string)[],"p_role_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "client_source": "manual"|"web","client_status": "nuevo"|"contactado"|"en_proceso"|"cerrado"|"descartado","drive_section": "links"|"archivos","price_currency": "CLP"|"UF"|"USD","profile_status": "pending"|"active"|"disabled","property_operation": "venta"|"arriendo"|"arriendo_temporal"|"arriendo_administracion","property_status": "borrador"|"publicada"|"pausada"|"vendida"|"arrendada"|"archivada","property_type": "casa"|"departamento"|"terreno"|"parcela"|"campo"|"oficina"|"local"|"local_comercial"|"bodega"|"estacionamiento"|"sepultura"|"sitio"|"agricola","ticket_status": "abierto"|"en_curso"|"resuelto"|"cerrado","visit_status": "pendiente"|"confirmada"|"realizada"|"cancelada"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "client_source": ["manual", "web"],"client_status": ["nuevo", "contactado", "en_proceso", "cerrado", "descartado"],"drive_section": ["links", "archivos"],"price_currency": ["CLP", "UF", "USD"],"profile_status": ["pending", "active", "disabled"],"property_operation": ["venta", "arriendo", "arriendo_temporal", "arriendo_administracion"],"property_status": ["borrador", "publicada", "pausada", "vendida", "arrendada", "archivada"],"property_type": ["casa", "departamento", "terreno", "parcela", "campo", "oficina", "local", "local_comercial", "bodega", "estacionamiento", "sepultura", "sitio", "agricola"],"ticket_status": ["abierto", "en_curso", "resuelto", "cerrado"],"visit_status": ["pendiente", "confirmada", "realizada", "cancelada"]
          }
        }
} as const
