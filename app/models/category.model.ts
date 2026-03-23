export interface Category {
  id: number;
  name: string | null;
  description: string | null;
  parentCategoryId: number | null;
}
