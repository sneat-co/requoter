import { TestBed } from '@angular/core/testing';
import { ASSET_SERVICE } from '@sneat/extension-assetus-contract';
import { ISpaceContext } from '@sneat/space-models';
import { IVehicleRef } from '@sneat/extension-requoter-contract';
import { of } from 'rxjs';
import { AssetusVehicleService } from './assetus-vehicle.service';

const space = { id: 'space1', type: 'family' } as ISpaceContext;

/** Records what AssetService was asked to do and returns canned asset contexts. */
class FakeAssetService {
  createArg: any = undefined;
  watchByIdArg: string | undefined;
  createCalls = 0;

  createAsset(request: any) {
    this.createCalls++;
    this.createArg = request;
    // Echo the requested asset back as the modern Assetus response.
    return of({ id: 'newAsset', asset: request });
  }
  watchAssetByID(_space: ISpaceContext, itemID: string) {
    this.watchByIdArg = itemID;
    return of({
      id: itemID,
      space: _space,
      dbo: {
        title: 'Existing car',
        status: 'active',
        category: 'vehicle',
        type: 'car',
        possession: 'owning',
        extraType: 'vehicle',
        extra: { make: 'Ford', model: 'Focus', regNumber: 'XY99 ZZZ' },
        yearOfBuild: 2020,
      },
    });
  }
  watchAssets() {
    return of([]);
  }
}

describe('AssetusVehicleService', () => {
  let service: AssetusVehicleService;
  let fake: FakeAssetService;

  beforeEach(() => {
    fake = new FakeAssetService();
    TestBed.configureTestingModule({
      providers: [
        AssetusVehicleService,
        { provide: ASSET_SERVICE, useValue: fake },
      ],
    });
    service = TestBed.inject(AssetusVehicleService);
  });

  // The fakes emit synchronously (of(...)), so the subscribe callback runs before
  // the assertions below it.
  function run<T>(obs: { subscribe: (cb: (v: T) => void) => unknown }): T {
    let value!: T;
    obs.subscribe((v) => (value = v));
    return value;
  }

  it('creates a prospective car flagged non-owned (undisclosed/draft), mapped to prospective', () => {
    const ref = run<IVehicleRef>(
      service.createVehicle(space, { make: 'Toyota', model: 'Corolla', ownership: 'prospective' }),
    );
    expect(fake.createArg.possession).toBe('undisclosed');
    expect(fake.createArg.status).toBe('draft');
    expect(ref.ownership).toBe('prospective'); // never returned as owned
  });

  it('creates an owned car as owning/active, mapped to owned', () => {
    const ref = run<IVehicleRef>(
      service.createVehicle(space, { make: 'Toyota', model: 'Corolla', ownership: 'owned' }),
    );
    expect(fake.createArg.possession).toBe('owning');
    expect(fake.createArg.status).toBe('active');
    expect(ref.ownership).toBe('owned');
  });

  it('carries make/model/reg into the created asset extra + display cache', () => {
    const ref = run<IVehicleRef>(
      service.createVehicle(space, {
        make: 'Toyota',
        model: 'Corolla',
        reg: 'AB12 CDE',
        year: 2019,
        ownership: 'owned',
      }),
    );
    expect(fake.createArg.extra).toMatchObject({
      make: 'Toyota',
      model: 'Corolla',
      regNumber: 'AB12 CDE',
    });
    expect(fake.createArg.yearOfBuild).toBe(2019);
    expect(ref.displayCache).toEqual({
      make: 'Toyota',
      model: 'Corolla',
      reg: 'AB12 CDE',
      year: 2019,
    });
  });

  it('selects an existing asset by id without creating a duplicate', () => {
    const ref = run<IVehicleRef>(service.selectVehicle(space, 'existing1'));
    expect(fake.watchByIdArg).toBe('existing1');
    expect(fake.createCalls).toBe(0); // no duplicate asset created
    expect(ref.assetId).toBe('existing1');
    expect(ref.ownership).toBe('owned');
  });
});
