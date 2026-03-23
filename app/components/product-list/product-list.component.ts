import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

import { Category } from '../../models/category.model';
import { Product } from '../../models/product.model';

export type ProductViewMode = 'grid' | 'table';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, CurrencyPipe],
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.css']
})
export class ProductListComponent {
  @Input() products: Product[] = [];
  @Input() categories: Category[] = [];
  @Input() loading = false;
  @Input() error: string | null = null;
  @Input() viewMode: ProductViewMode = 'grid';

  @Output() editProduct = new EventEmitter<Product>();
  @Output() deleteProduct = new EventEmitter<Product>();
  @Output() viewModeChange = new EventEmitter<ProductViewMode>();

  selectView(mode: ProductViewMode): void {
    this.viewModeChange.emit(mode);
  }

  categoryName(categoryId: number): string {
    return this.categories.find((category) => category.id === categoryId)?.name ?? 'Uncategorized';
  }

  trackProduct(index: number, product: Product): number {
    return product.id;
  }
}
