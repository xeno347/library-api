// src/circulation/dto/issue-book.dto.ts
import { IsString, IsNotEmpty } from 'class-validator';

export class IssueBookDto {
  @IsString()
  @IsNotEmpty()
  barcode: string;

  @IsString()
  @IsNotEmpty()
  userId: string;
}