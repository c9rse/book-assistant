export type BookStatus = "want_to_read" | "reading" | "read";

export interface Book {
  id: number;
  title: string;
  author: string;
  year: number | null;
  genre: string;
  status: BookStatus | string;
  rating: number | null;
  notes: string;
  created_at: string;
}

export interface BooksPayload {
  count: number;
  books: Book[];
}

export interface ReferenceStatus {
  value: string;
  label: string;
}

export interface ReferencePayload {
  genres: string[];
  statuses: ReferenceStatus[];
  external_service: {
    base_url: string;
    search_path: string;
    description: string;
    cache_ttl_seconds: number;
  };
  limits: {
    max_output_chars: number;
    search_limit: number;
    external_limit: number;
  };
  approval_required: string[];
}

export interface ToolResult {
  text: string;
  isError: boolean;
}

export interface PromptArgument {
  name: string;
  description?: string;
  required?: boolean;
}

export interface PromptInfo {
  name: string;
  title?: string;
  description?: string;
  arguments: PromptArgument[];
}

export interface ActionResult {
  error?: string;
}

export interface ConnectionState {
  ok: boolean;
  message: string;
}
