import { Firestore as AngularFirestore } from 'firebase/firestore';
import { Injectable, Injector, inject } from '@angular/core';
import { SneatApiService } from '@sneat/api';
import { ISpaceContext } from '@sneat/space-models';
import { ModuleSpaceItemService } from '@sneat/space-services';
import { ASSET_SERVICE, IAssetService } from '@sneat/extension-assetus-contract';
import { CONTACTUS_SPACE_SERVICE } from '@sneat/extension-contactus-contract';
import {
  IAssetVehicleContext,
} from '@sneat/mod-assetus-core';
import {
  IProfileView,
  IRequoterProfileService,
  IStoredProfileBrief,
  IStoredProfileDbo,
} from '@sneat/extension-requoter-contract';
import { Observable, combineLatest, of } from 'rxjs';
import { catchError, map, startWith, switchMap } from 'rxjs/operators';
import { assetToVehicleRef } from '../assetus/asset-to-vehicle-ref';
import {
  composeProfileView,
  DocumentAsset,
  documentAssetToInsurance,
  mapProfileDrivers,
} from '../assetus/profile-view-compose';

/**
 * Reads the thin stored profile at `/spaces/{id}/ext/requoter/profiles/{id}` and
 * composes an {@link IProfileView} by re-reading the referenced canonical records
 * directly from Firestore — the car + insurance document via the Assetus
 * {@link AssetService}, driver names via the (optional) contactus space service.
 * It is bound to `REQUOTER_PROFILE_SERVICE` in `provideRequoter()`, so the
 * shared details page depends on the contract token only and the store can be
 * repointed here without touching the UI.
 */
@Injectable()
export class RequoterProfileService
  extends ModuleSpaceItemService<IStoredProfileBrief, IStoredProfileDbo>
  implements IRequoterProfileService
{
  private readonly assetService = inject<IAssetService>(ASSET_SERVICE);
  // Optional: enrich driver names when the host provides contactus; otherwise the
  // view falls back to showing the contact id. Keeps this service host-agnostic.
  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE, {
    optional: true,
  });

  constructor() {
    super(
      inject(Injector),
      'requoter',
      'profiles',
      inject(AngularFirestore),
      inject(SneatApiService),
    );
  }

  watchProfileView(
    space: ISpaceContext,
    profileID: string,
  ): Observable<IProfileView> {
    return this.watchModuleSpaceItem(space, profileID).pipe(
      switchMap((item) => {
        const dbo = item.dbo ?? undefined;

        const vehicle$ = dbo?.assetID
          ? this.assetService.watchAssetByID(space, dbo.assetID).pipe(
              map((asset) => {
                const ctx = asset as unknown as IAssetVehicleContext;
                const name = (ctx.dbo?.title ?? ctx.brief?.title ?? '') as string;
                return { ref: assetToVehicleRef(ctx), name };
              }),
              catchError(() => of(undefined)),
              startWith(undefined),
            )
          : of(undefined);

        const insurance$ = dbo?.insuranceDocID
          ? this.assetService.watchAssetByID(space, dbo.insuranceDocID).pipe(
              map((asset) =>
                documentAssetToInsurance(
                  asset as unknown as DocumentAsset,
                  dbo?.coverStartDate,
                ),
              ),
              catchError(() =>
                of(documentAssetToInsurance(undefined, dbo?.coverStartDate)),
              ),
              startWith(documentAssetToInsurance(undefined, dbo?.coverStartDate)),
            )
          : of(documentAssetToInsurance(undefined, dbo?.coverStartDate));

        const contactIDs = dbo?.contactIDs ?? [];
        const drivers$ = this.contactusSpaceService
          ? this.contactusSpaceService.watchContactBriefs(space.id).pipe(
              map((contacts) => mapProfileDrivers(contacts, contactIDs)),
              catchError(() => of(mapProfileDrivers([], contactIDs))),
              startWith(mapProfileDrivers([], contactIDs)),
            )
          : of(mapProfileDrivers([], contactIDs));

        return combineLatest([vehicle$, insurance$, drivers$]).pipe(
          map(([vehicle, insurance, drivers]) =>
            composeProfileView(
              profileID,
              dbo,
              vehicle?.ref,
              vehicle?.name,
              insurance,
              drivers,
            ),
          ),
        );
      }),
    );
  }
}
