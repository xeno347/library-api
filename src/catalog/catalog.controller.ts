// library-api/src/catalog/catalog.controller.ts
import { Controller, Post, Get, Body, UseGuards } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { CreateBookDto } from './dto/create-book.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  // Protected route: Only authenticated users (Librarians) can add books
  @UseGuards(JwtAuthGuard)
  @Post('books')
  async createBook(@Body() createBookDto: CreateBookDto) {
    return this.catalogService.addBook(createBookDto);
  }

  // Public route: Anyone visiting the site can see the book list
  @Get('books')
  async getCatalog() {
    return this.catalogService.getAllBooks();
  }
}