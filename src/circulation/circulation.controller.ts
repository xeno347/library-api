// src/circulation/circulation.controller.ts
import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { CirculationService } from './circulation.service';

// Ensure these paths match your folder structure exactly
import { IssueBookDto } from './dto/issue-book.dto';
import { ReturnBookDto } from './dto/return-book.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('circulation')
@UseGuards(JwtAuthGuard)
export class CirculationController {
  constructor(private readonly circulationService: CirculationService) {}

  @Post('issue')
  async issueBook(@Body() issueBookDto: IssueBookDto) {
    return this.circulationService.issueBook(issueBookDto);
  }

  @Post('return')
  async returnBook(@Body() returnBookDto: ReturnBookDto) {
    return this.circulationService.returnBook(returnBookDto);
  }
}