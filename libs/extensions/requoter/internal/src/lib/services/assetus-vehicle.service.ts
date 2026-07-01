import { Injectable, inject } from '@angular/core';
import { ISpaceContext } from '@sneat/space-models';
import { AssetService } from '@sneat/ext-assetus-components';
import {
  IAssetDboBase,
  IAssetVehicleContext,
  IAssetVehicleExtra,
} from '@sneat/mod-assetus-core';
import {
  IRequoterVehicleService,
  IVehicleInput,
  IVehicleRef,
} from '@sneat/extension-requoter-contract';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { assetToVehicleRef } from '../assetus/asset-to-vehicle-ref';

/**
 * Create/select the car through Assetus (`AssetService`) and return an
 * `IVehicleRef` via the shared `assetToVehicleRef` mapper — ReQuoter never writes
 * the asset record directly. Bound to `REQUOTER_VEHICLE_SERVICE` by
 * `provideRequoterVehicle()` (route-scoped, since it needs `AssetService`).
 *
 * Prospective encoding: a car "under consideration" is created with
 * `possession: 'undisclosed'` + `status: 'draft'` so it is not surfaced as an
 * owned asset; a car the user has is `possession: 'owning'` + `status: 'active'`.
 * This matches the read-side `assetToVehicleRef` heuristic (undisclosed →
 * prospective). If the Assetus session defines a canonical prospective marker,
 * only this encoding + the mapper change. Verifies
 * assetus-car-integration#ac:prospective-created-non-owned and
 * #ac:owned-car-selected-from-existing.
 */
@Injectable()
export class AssetusVehicleService implements IRequoterVehicleService {
  private readonly assetService = inject(AssetService);

  watchVehicles(space: ISpaceContext): Observable<IVehicleRef[]> {
    return this.assetService
      .watchSpaceAssets<'vehicle', IAssetVehicleExtra>(space, 'vehicle')
      .pipe(map((assets) => assets.map((a) => assetToVehicleRef(a))));
  }

  createVehicle(
    space: ISpaceContext,
    input: IVehicleInput,
  ): Observable<IVehicleRef> {
    const owned = input.ownership === 'owned';
    // The created/updated audit fields on IAssetDboBase are set server-side by the
    // Assetus create endpoint, so we cast the client-built asset (which carries
    // only what the user entered) to the persisted shape.
    const asset = {
      title:
        input.name?.trim() ||
        [input.make, input.model].filter(Boolean).join(' ') ||
        'Car',
      status: owned ? 'active' : 'draft',
      category: 'vehicle',
      type: 'car',
      possession: owned ? 'owning' : 'undisclosed',
      extraType: 'vehicle',
      extra: {
        make: input.make ?? '',
        model: input.model ?? '',
        regNumber: input.reg ?? '',
        engineType: '',
        engineFuel: '',
      },
      ...(input.year ? { yearOfBuild: input.year } : {}),
    } as unknown as IAssetDboBase<'vehicle', IAssetVehicleExtra>;
    return this.assetService
      .createAsset<'vehicle', IAssetVehicleExtra>(space, {
        spaceID: space.id,
        asset,
      })
      .pipe(map((ctx) => assetToVehicleRef(ctx)));
  }

  selectVehicle(
    space: ISpaceContext,
    assetId: string,
  ): Observable<IVehicleRef> {
    return this.assetService
      .watchAssetByID<IAssetDboBase<'vehicle', IAssetVehicleExtra>>(
        space,
        assetId,
      )
      .pipe(map((ctx) => assetToVehicleRef(ctx as unknown as IAssetVehicleContext)));
  }
}
