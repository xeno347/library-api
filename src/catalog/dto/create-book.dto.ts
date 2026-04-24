// library-api/src/catalog/dto/create-book.dto.ts
import { IsString, IsNotEmpty, IsNumber, Min, IsOptional } from 'class-validator';

export class CreateBookDto {
  @IsString()
  @IsNotEmpty()
  isbn: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsNotEmpty()
  categoryName: string;

  @IsString()
  @IsNotEmpty()
  authorName: string;

  @IsString()
  @IsNotEmpty()
  publisherName: string;

  @IsString()
  @IsNotEmpty()
  coverColor: string;

  @IsNumber()
  @Min(1)
  numberOfCopies: number;

  @IsString()
  @IsNotEmpty()
  branchId: string;
}