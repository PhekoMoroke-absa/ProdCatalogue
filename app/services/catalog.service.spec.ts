import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { environment } from '../../environments/environment';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  let service: CatalogService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(CatalogService);
    httpMock = TestBed.inject(HttpTestingController);

    // Flush the two constructor-initiated requests
    httpMock.expectOne(`${environment.apiUrl}/api/Categories`).flush([
      { id: 1, name: 'Electronics', description: null, parentCategoryId: null }
    ]);
    httpMock
      .expectOne(req => req.method === 'GET' && req.url.includes('/api/Products'))
      .flush({ items: [], totalCount: 0, page: 1, pageSize: 10 });
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should populate categories on init', () => {
    let count = 0;
    service.categories$.subscribe(cats => (count = cats.length));
    expect(count).toBe(1);
  });
});
