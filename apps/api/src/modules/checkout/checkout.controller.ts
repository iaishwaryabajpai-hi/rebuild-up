import { AuthGuard } from '@nestjs/passport';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Controller, Post, Get, Body, Param, Query, HttpCode, HttpStatus, Req, UseGuards } from '@nestjs/common';
import { CheckoutService } from './checkout.service';
import { PlaceOrderDto, BookSlotDto } from './checkout.dto';

@Controller('checkout')
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Get('readiness')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.PATIENT)
  async checkReadiness(@Req() req: { user: { id: string } }) {
    return this.checkoutService.checkReadiness(req.user.id);
  }

  @Post('place-order')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.PATIENT)
  @HttpCode(HttpStatus.CREATED)
  async placeOrder(@Body() dto: PlaceOrderDto, @Req() req: { user: { id: string } }) {
    return this.checkoutService.placeOrder(dto, req.user.id);
  }

  @Get('doctor-slots')
  async getDoctorSlots(@Query('doctorId') doctorId?: string) {
    return this.checkoutService.getDoctorSlots(doctorId);
  }

  @Post('book-slot')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.PATIENT)
  @HttpCode(HttpStatus.OK)
  async bookSlot(@Body() dto: BookSlotDto, @Req() req: { user: { id: string } }) {
    return this.checkoutService.bookSlot(dto, req.user.id);
  }

  @Get('order/:id/prescriptions')
  @UseGuards(AuthGuard('jwt'),RolesGuard)
  @Roles(UserRole.CLINICIAN)
  prescriptionChoices(@Req() req:{user:{id:string}},@Param('id') id:string) {
    return this.checkoutService.prescriptionChoices(id,req.user.id);
  }

  @Post('order/:id/approve-prescription')
  @UseGuards(AuthGuard('jwt'),RolesGuard)
  @Roles(UserRole.CLINICIAN)
  approvePrescription(@Req() req:{user:{id:string}},@Param('id') id:string,@Body('prescriptionId') rxId:string) {
    return this.checkoutService.approveOrderPrescription(id,req.user.id,rxId);
  }

  @Get('pharmacies')
  @UseGuards(AuthGuard('jwt'),RolesGuard)
  @Roles(UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  pharmacies() {return this.checkoutService.pharmacies();}

  @Post('order/:id/pharmacy')
  @UseGuards(AuthGuard('jwt'),RolesGuard)
  @Roles(UserRole.CLINICIAN,UserRole.MEDICAL_ADMIN)
  routePharmacy(@Req() req:{user:{id:string;role:string}},@Param('id') id:string,@Body('pharmacyId') pharmacyId:string) {
    return this.checkoutService.routePharmacy(id,pharmacyId,req.user);
  }

  @Get('clinician-orders')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.CLINICIAN, UserRole.MEDICAL_ADMIN)
  async clinicianOrders(@Req() req: { user: { id: string; role: UserRole } }) {
    return this.checkoutService.listClinicianOrders(req.user.id, req.user.role === UserRole.MEDICAL_ADMIN);
  }

  @Get('order/:id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.PATIENT)
  async getOrder(@Param('id') id: string, @Req() req: { user: { id: string } }) {
    return this.checkoutService.getOrder(id, req.user.id);
  }
}
