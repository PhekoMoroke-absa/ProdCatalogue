import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, catchError, finalize, tap, throwError } from 'rxjs';

import { environment } from '../../environments/environment';
import { Category } from '../models/category.model';
import { PagedResult, Product, ProductDraft } from '../models/product.model';

export interface ProductQuery {
  query?: string;
  categoryId?: number | null;
  page?: number;
  pageSize?: number;
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  private readonly productsSubject = new BehaviorSubject<Product[]>([]);
  private readonly categoriesSubject = new BehaviorSubject<Category[]>([]);
  private readonly totalCountSubject = new BehaviorSubject<number>(0);
  private readonly loadingSubject = new BehaviorSubject<boolean>(false);
  private readonly errorSubject = new BehaviorSubject<string | null>(null);

  readonly products$ = this.productsSubject.asObservable();
  readonly categories$ = this.categoriesSubject.asObservable();
  readonly totalCount$ = this.totalCountSubject.asObservable();
  readonly loading$ = this.loadingSubject.asObservable();
  readonly error$ = this.errorSubject.asObservable();

  private currentQuery: ProductQuery = { page: 1, pageSize: 10 };

  constructor() {
    this.loadCategories().subscribe({ error: () => {} });
    this.loadProducts().subscribe({ error: () => {} });
  }

  loadProducts(query?: ProductQuery): Observable<PagedResult<Product>> {
    if (query) {
      this.currentQuery = { ...this.currentQuery, ...query };
    }

    let params = new HttpParams()
      .set('page', String(this.currentQuery.page ?? 1))
      .set('pageSize', String(this.currentQuery.pageSize ?? 10));

    if (this.currentQuery.query) {
      params = params.set('query', this.currentQuery.query);
    }
    if (this.currentQuery.categoryId != null) {
      params = params.set('categoryId', String(this.currentQuery.categoryId));
    }

    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    return this.http.get<PagedResult<Product>>(`${this.base}/api/Products`, { params }).pipe(
      tap(result => {
        const items = (result.items ?? []).map(p => ({
          ...p,
          price: typeof p.price === 'number'
            ? p.price
            : parseFloat(String(p.price).replace(/[^0-9.]/g, '')) || 0
        }));
        this.productsSubject.next(items);
        this.totalCountSubject.next(result.totalCount);
      }),
      catchError(err => {
        this.errorSubject.next(err.error?.message ?? err.message ?? 'Failed to load products.');
        return throwError(() => err);
      }),
      finalize(() => this.loadingSubject.next(false))
    );
  }

  loadCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.base}/api/Categories`).pipe(
      tap(categories => this.categoriesSubject.next(categories)),
      catchError(err => {
        this.errorSubject.next(err.error?.message ?? err.message ?? 'Failed to load categories.');
        return throwError(() => err);
      })
    );
  }

  addProduct(draft: ProductDraft): Observable<Product> {
    this.loadingSubject.next(true);
    return this.http.post<Product>(`${this.base}/api/Products`, draft).pipe(
      tap(() => this.loadProducts().subscribe({ error: () => {} })),
      catchError(err => {
        this.errorSubject.next(err.error?.message ?? err.message ?? 'Failed to add product.');
        return throwError(() => err);
      }),
      finalize(() => this.loadingSubject.next(false))
    );
  }

  updateProduct(id: number, draft: ProductDraft): Observable<Product> {
    this.loadingSubject.next(true);
    return this.http.put<Product>(`${this.base}/api/Products/${id}`, draft).pipe(
      tap(() => this.loadProducts().subscribe({ error: () => {} })),
      catchError(err => {
        this.errorSubject.next(err.error?.message ?? err.message ?? 'Failed to update product.');
        return throwError(() => err);
      }),
      finalize(() => this.loadingSubject.next(false))
    );
  }

  deleteProduct(id: number): Observable<void> {
    this.loadingSubject.next(true);
    return this.http.delete<void>(`${this.base}/api/Products/${id}`).pipe(
      tap(() => this.loadProducts().subscribe({ error: () => {} })),
      catchError(err => {
        this.errorSubject.next(err.error?.message ?? err.message ?? 'Failed to delete product.');
        return throwError(() => err);
      }),
      finalize(() => this.loadingSubject.next(false))
    );
  }

  addCategory(name: string): Observable<Category> {
    this.loadingSubject.next(true);
    return this.http.post<Category>(`${this.base}/api/Categories`, {
      name,
      description: null,
      parentCategoryId: null
    }).pipe(
      tap(category => this.categoriesSubject.next([...this.categoriesSubject.value, category])),
      catchError(err => {
        this.errorSubject.next(err.error?.message ?? err.message ?? 'Failed to add category.');
        return throwError(() => err);
      }),
      finalize(() => this.loadingSubject.next(false))
    );
  }

  clearError(): void {
    this.errorSubject.next(null);
  }
}
