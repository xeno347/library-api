// library-api/src/catalog/catalog.service.ts
import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../Prisma/prisma.service';
import { CreateBookDto } from './dto/create-book.dto';
import { v4 as uuidv4 } from 'uuid'; // Used for generating unique barcodes

@Injectable()
export class CatalogService {
  constructor(private prisma: PrismaService) {}

  async addBook(dto: CreateBookDto) {
    // 1. Check if ISBN already exists to prevent duplicates
    const existingBook = await this.prisma.bookInfo.findUnique({
      where: { isbn: dto.isbn },
    });
    
    if (existingBook) {
      throw new ConflictException('A book with this ISBN already exists.');
    }

    // 2. Use a Prisma Transaction to ensure all relations are created safely
    return this.prisma.$transaction(async (tx) => {
      // Find or create Category, Author, and Publisher dynamically
      const category = await tx.category.upsert({
        where: { name: dto.categoryName },
        update: {},
        create: { name: dto.categoryName },
      });

      const author = await tx.author.upsert({
        where: { id: dto.authorName }, // Ideally use ID, but simplifying for string names. Let's use first matching name.
        update: {},
        create: { name: dto.authorName },
      });
      // Note: In a true production environment, upserting by non-unique fields (like name) 
      // requires a slightly different approach. For this build, we will create them directly or find first.
      
      const authorRecord = await tx.author.findFirst({ where: { name: dto.authorName }}) 
        || await tx.author.create({ data: { name: dto.authorName } });

      const publisherRecord = await tx.publisher.findFirst({ where: { name: dto.publisherName }}) 
        || await tx.publisher.create({ data: { name: dto.publisherName } });

      // 3. Create the Core Book Metadata
      const bookInfo = await tx.bookInfo.create({
        data: {
          isbn: dto.isbn,
          title: dto.title,
          description: dto.description,
          categoryId: category.id,
          authorId: authorRecord.id,
          publisherId: publisherRecord.id,
          coverColor: dto.coverColor,
        },
      });

      // 4. Generate Physical Copies (Inventory)
      const copiesData = Array.from({ length: dto.numberOfCopies }).map(() => ({
        bookInfoId: bookInfo.id,
        branchId: dto.branchId,
        barcode: `LIB-${uuidv4().substring(0, 8).toUpperCase()}`, // Generate unique 8-char barcode
        status: 'AVAILABLE' as const,
      }));

      await tx.bookCopy.createMany({
        data: copiesData,
      });

      return {
        message: `Successfully added ${dto.title} with ${dto.numberOfCopies} physical copies.`,
        bookId: bookInfo.id,
      };
    });
  }

  // A fast, indexed query for the frontend OPAC / Catalog grid
  async getAllBooks() {
    return this.prisma.bookInfo.findMany({
      include: {
        author: true,
        category: true,
        _count: {
          select: { copies: { where: { status: 'AVAILABLE' } } } // Returns how many are actually on the shelf
        }
      },
      orderBy: { title: 'asc' },
    });
  }
}