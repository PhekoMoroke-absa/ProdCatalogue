import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, map } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { CategoryFilterComponent } from './components/category-filter/category-filter.component';
import { ProductFormComponent } from './components/product-form/product-form.component';
import { ProductListComponent, ProductViewMode } from './components/product-list/product-list.component';
import { SearchBarComponent } from './components/search-bar/search-bar.component';
import { Category } from './models/category.model';
import { Product, ProductDraft } from './models/product.model';
import { CatalogService } from './services/catalog.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    SearchBarComponent,
    CategoryFilterComponent,
    ProductListComponent,
    ProductFormComponent
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  private readonly catalogService = inject(CatalogService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  private readonly searchSubject = new Subject<string>();

  readonly products$ = this.catalogService.products$;
  readonly categories$ = this.catalogService.categories$;
  readonly loading$ = this.catalogService.loading$;
  readonly error$ = this.catalogService.error$;
  readonly totalCount$ = this.catalogService.totalCount$;
  readonly totalPages$ = this.totalCount$.pipe(
    map(count => Math.ceil(count / this.pageSize) || 1)
  );

  readonly categoryForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(30)]]
  });

  selectedCategoryId: number | null = null;
  searchTerm = '';
  viewMode: ProductViewMode = 'grid';
  selectedProduct: Product | null = null;
  showProductForm = false;
  userMessage = '';
  currentPage = 1;
  readonly pageSize = 10;

  constructor() {
    this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(query => {
      this.currentPage = 1;
      this.catalogService.loadProducts({ query: query || undefined, page: 1 }).subscribe({ error: () => {} });
    });
  }

  onSearchChanged(value: string): void {
    this.searchTerm = value;
    this.searchSubject.next(value);
  }

  onCategoryChanged(value: number | null): void {
    this.selectedCategoryId = value;
    this.currentPage = 1;
    this.catalogService.loadProducts({ categoryId: value, page: 1 }).subscribe({ error: () => {} });
  }

  onViewModeChanged(mode: ProductViewMode): void {
    this.viewMode = mode;
  }

  onPageChanged(page: number): void {
    this.currentPage = page;
    this.catalogService.loadProducts({ page }).subscribe({ error: () => {} });
  }

  openNewProductForm(): void {
    this.selectedProduct = null;
    this.showProductForm = true;
    this.userMessage = '';
  }

  editProduct(product: Product): void {
    this.selectedProduct = product;
    this.showProductForm = true;
    this.userMessage = '';
  }

  cancelProductForm(): void {
    this.selectedProduct = null;
    this.showProductForm = false;
  }

  saveProduct(draft: ProductDraft): void {
    const request$ = this.selectedProduct
      ? this.catalogService.updateProduct(this.selectedProduct.id, draft)
      : this.catalogService.addProduct(draft);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.userMessage = this.selectedProduct
          ? 'Product updated successfully.'
          : 'Product added successfully.';
        this.showProductForm = false;
        this.selectedProduct = null;
      }
    });
  }

  deleteProduct(product: Product): void {
    const confirmed = window.confirm(`Delete product "${product.name}"?`);
    if (!confirmed) {
      return;
    }

    this.catalogService
      .deleteProduct(product.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.userMessage = `Deleted "${product.name}".`;
        }
      });
  }

  addCategory(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }

    const categoryName = this.categoryForm.controls.name.getRawValue();
    this.catalogService
      .addCategory(categoryName)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.userMessage = `Category "${categoryName.trim()}" added.`;
          this.categoryForm.reset({ name: '' });
        }
      });
  }

  clearError(): void {
    this.catalogService.clearError();
  }

  trackCategory(index: number, category: Category): number {
    return category.id;
  }
}
