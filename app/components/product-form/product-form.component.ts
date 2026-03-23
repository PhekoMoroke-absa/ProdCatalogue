import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Category } from '../../models/category.model';
import { Product, ProductDraft } from '../../models/product.model';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './product-form.component.html',
  styleUrls: ['./product-form.component.css']
})
export class ProductFormComponent implements OnChanges {
  @Input() categories: Category[] = [];
  @Input() product: Product | null = null;

  @Output() save = new EventEmitter<ProductDraft>();
  @Output() cancel = new EventEmitter<void>();

  private readonly formBuilder = inject(FormBuilder);

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    categoryId: ['', [Validators.required]],
    sku: [''],
    price: [0, [Validators.required, Validators.min(0.01)]],
    quantity: [0, [Validators.required, Validators.min(0)]],
    description: ['', [Validators.maxLength(300)]]
  });

  get isEditMode(): boolean {
    return !!this.product;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['product']) {
      if (this.product) {
        this.form.setValue({
          name: this.product.name ?? '',
          categoryId: String(this.product.categoryId),
          sku: this.product.sku ?? '',
          price: this.product.price,
          quantity: this.product.quantity,
          description: this.product.description ?? ''
        });
      } else {
        this.form.reset({
          name: '',
          categoryId: '',
          sku: '',
          price: 0,
          quantity: 0,
          description: ''
        });
      }
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.save.emit({
      name: value.name.trim(),
      categoryId: Number(value.categoryId),
      sku: value.sku.trim(),
      price: Number(value.price),
      quantity: Number(value.quantity),
      description: value.description.trim()
    });
  }
}
