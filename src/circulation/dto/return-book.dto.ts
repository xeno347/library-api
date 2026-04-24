// src/circulation/dto/return-book.dto.ts
import { IsString, IsNotEmpty } from 'class-validator';

export class ReturnBookDto {
  @IsString()
  @IsNotEmpty()
  barcode: string;
}