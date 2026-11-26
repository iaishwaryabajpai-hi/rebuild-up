import { ConflictException, NotFoundException } from '@nestjs/common';
import { VisitService } from '../../src/modules/visit/visit.service';

describe('Doctor visit workspace', () => {
  it('limits a doctor’s visit detail to their own consultation', async () => {
    const findFirst = jest.fn().mockResolvedValue(null);
    const service = new VisitService({visit:{findFirst}} as any, {} as any);
    await expect(service.getVisit('visit', 'doctor', 'CLINICIAN')).rejects.toBeInstanceOf(NotFoundException);
    expect(findFirst.mock.calls[0][0].where).toEqual({AND:[{id:'visit'},{clinicianId:'doctor'}]});
  });

  it('checks the reviewed revision inside the signing transaction', async () => {
    const tx = {visit:{updateMany:jest.fn().mockResolvedValue({count:1})},
      visitDraft:{findUnique:jest.fn().mockResolvedValue({revision:2}),deleteMany:jest.fn()}};
    const service = new VisitService({$transaction:(operation: (value:typeof tx)=>Promise<unknown>)=>operation(tx)} as any, {} as any);
    await expect(service.sign('visit','doctor',{revision:1,patientId:'patient',notes:'Reviewed',summary:'Visit summary'})).rejects.toBeInstanceOf(ConflictException);
    expect(tx.visitDraft.deleteMany).not.toHaveBeenCalled();
  });
});
