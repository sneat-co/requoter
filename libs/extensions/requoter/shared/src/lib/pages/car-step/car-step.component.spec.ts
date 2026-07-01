import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ISpaceContext } from '@sneat/space-models';
import {
  IRequoterVehicleService,
  IVehicleInput,
  IVehicleRef,
  REQUOTER_VEHICLE_SERVICE,
} from '@sneat/extension-requoter-contract';
import { of } from 'rxjs';
import { CarStepComponent } from './car-step.component';

const space = { id: 'space1', type: 'family' } as ISpaceContext;

function refOf(assetId: string, ownership: IVehicleRef['ownership']): IVehicleRef {
  return { assetId, ownership, displayCache: { make: '', model: '', reg: '', year: 0 } };
}

class FakeVehicleService implements IRequoterVehicleService {
  createArg?: IVehicleInput;
  selectArg?: string;
  watchVehicles() {
    return of([refOf('existing1', 'owned')]);
  }
  createVehicle(_s: ISpaceContext, input: IVehicleInput) {
    this.createArg = input;
    return of(refOf('created1', input.ownership));
  }
  selectVehicle(_s: ISpaceContext, assetId: string) {
    this.selectArg = assetId;
    return of(refOf(assetId, 'owned'));
  }
}

function setup(): { fixture: ComponentFixture<CarStepComponent>; fake: FakeVehicleService } {
  const fake = new FakeVehicleService();
  TestBed.configureTestingModule({
    imports: [CarStepComponent],
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
    providers: [{ provide: REQUOTER_VEHICLE_SERVICE, useValue: fake }],
  }).overrideComponent(CarStepComponent, { set: { template: '' } });
  const fixture = TestBed.createComponent(CarStepComponent);
  fixture.componentRef.setInput('$space', space);
  fixture.detectChanges();
  return { fixture, fake };
}

describe('CarStepComponent', () => {
  it('creating a "considering" car routes to a prospective create and emits the ref', () => {
    const { fixture, fake } = setup();
    const cmp = fixture.componentInstance;
    const emitted: IVehicleRef[] = [];
    cmp.vehicleSelected.subscribe((r) => emitted.push(r));

    cmp.$ownership.set('prospective');
    cmp.$make.set('Toyota');
    cmp.createNew();

    expect(fake.createArg?.ownership).toBe('prospective');
    expect(fake.createArg?.make).toBe('Toyota');
    expect(emitted[emitted.length - 1]?.ownership).toBe('prospective');
  });

  it('creating an owned car routes to an owned create', () => {
    const { fixture, fake } = setup();
    const cmp = fixture.componentInstance;
    cmp.$ownership.set('owned');
    cmp.$make.set('Ford');
    cmp.createNew();
    expect(fake.createArg?.ownership).toBe('owned');
  });

  it('picking an existing car routes to selectVehicle (no create) and emits', () => {
    const { fixture, fake } = setup();
    const cmp = fixture.componentInstance;
    const emitted: IVehicleRef[] = [];
    cmp.vehicleSelected.subscribe((r) => emitted.push(r));

    cmp.selectExisting(refOf('existing1', 'owned'));

    expect(fake.selectArg).toBe('existing1');
    expect(fake.createArg).toBeUndefined(); // no duplicate create
    expect(emitted[emitted.length - 1]?.assetId).toBe('existing1');
  });

  it('loads existing vehicles for selection from the service', () => {
    const { fixture } = setup();
    expect(fixture.componentInstance.$vehicles().length).toBe(1);
  });

  it('cannot create without a make', () => {
    const { fixture } = setup();
    const cmp = fixture.componentInstance;
    cmp.$make.set('');
    expect(cmp.canCreate()).toBe(false);
    cmp.$make.set('Toyota');
    expect(cmp.canCreate()).toBe(true);
  });
});
