import { Controller, Post, Get, Body, Param, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { CheckoutService } from './checkout.service';
import { PlaceOrderDto, BookSlotDto } from './checkout.dto';

@Controller('checkout')
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post('place-order')
  @HttpCode(HttpStatus.CREATED)
  async placeOrder(@Body() dto: PlaceOrderDto) {
    return this.checkoutService.placeOrder(dto);
  }

  @Get('doctor-slots')
  async getDoctorSlots(@Query('doctorId') doctorId?: string) {
    return this.checkoutService.getDoctorSlots(doctorId);
  }

  @Post('book-slot')
  @HttpCode(HttpStatus.OK)
  async bookSlot(@Body() dto: BookSlotDto) {
    return this.checkoutService.bookSlot(dto);
  }

  @Get('order/:id')
  async getOrder(@Param('id') id: string) {
    return this.checkoutService.getOrder(id);
  }
}
