import { IsString, IsNotEmpty, IsEmail, IsOptional, IsNumber, IsBoolean, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class ShippingAddressDto {
  @IsString()
  @IsNotEmpty()
  addressLine1!: string;

  @IsString()
  @IsOptional()
  addressLine2?: string;

  @IsString()
  @IsNotEmpty()
  city!: string;

  @IsString()
  @IsNotEmpty()
  state!: string;

  @IsString()
  @IsNotEmpty()
  pincode!: string;

  @IsString()
  @IsOptional()
  deliveryInstructions?: string;
}

export class PaymentDataDto {
  @IsString()
  @IsNotEmpty()
  paymentId!: string;

  @IsString()
  @IsOptional()
  orderId?: string;

  @IsString()
  @IsOptional()
  method?: string;

  @IsString()
  @IsOptional()
  signature?: string;
}

export class PlaceOrderDto {
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsOptional()
  age?: string | number;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  heightCm?: string | number;

  @IsOptional()
  weightKg?: string | number;

  @IsOptional()
  targetWeightKg?: string | number;

  @IsOptional()
  @IsNumber()
  bmi?: number;

  @IsOptional()
  @IsBoolean()
  contraindications?: boolean;

  @IsOptional()
  priorAttempts?: string[];

  @IsString()
  @IsNotEmpty()
  planId!: string;

  @IsString()
  @IsNotEmpty()
  planName!: string;

  @IsOptional()
  @IsString()
  flavor?: string;

  @IsNumber()
  amount!: number;

  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress!: ShippingAddressDto;

  @ValidateNested()
  @Type(() => PaymentDataDto)
  paymentData!: PaymentDataDto;
}

export class BookSlotDto {
  @IsString()
  @IsNotEmpty()
  orderId!: string;

  @IsOptional()
  @IsString()
  doctorId?: string;

  @IsString()
  @IsNotEmpty()
  consultDate!: string;

  @IsString()
  @IsNotEmpty()
  consultTime!: string;

  @IsOptional()
  @IsString()
  nurseVisitDate?: string;

  @IsOptional()
  @IsString()
  nurseVisitTime?: string;
}
