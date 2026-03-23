export interface Product {
  id: number;
  name: string | null;
  description: string | null;
  sku: string | null;
  price: number;
  quantity: number;
  categoryId: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductDraft {
  name: string;
  description: string;
  sku: string;
  price: number;
  quantity: number;
  categoryId: number;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}
