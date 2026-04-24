// library-api/src/circulation/circulation.service.ts
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../Prisma/prisma.service';
import { IssueBookDto } from './dto/issue-book.dto';
import { ReturnBookDto } from './dto/return-book.dto';

@Injectable()
export class CirculationService {
  constructor(private prisma: PrismaService) {}

  async issueBook(dto: IssueBookDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Validate User & Fetch Branch Settings
      const user = await tx.user.findUnique({
        where: { id: dto.userId },
        include: { branch: { include: { settings: true } } }
      });

      if (!user || user.status !== 'ACTIVE') {
        throw new BadRequestException('User is not active or does not exist.');
      }

      // 2. Enforce Borrow Limits
      const activeBorrows = await tx.borrowRecord.count({
        where: { userId: user.id, status: 'ACTIVE' }
      });

      const maxLimit = user.branch.settings?.maxBorrowLimit || 5;
      if (activeBorrows >= maxLimit) {
        throw new BadRequestException(`User has reached the maximum borrowing limit of ${maxLimit}.`);
      }

      // 3. Find the exact physical copy via barcode
      const copy = await tx.bookCopy.findUnique({
        where: { barcode: dto.barcode }
      });

      if (!copy) throw new NotFoundException('Book copy not found.');
      if (copy.status !== 'AVAILABLE') throw new BadRequestException(`Book is currently ${copy.status}.`);

      // 4. Calculate Due Date (Default to 14 days if settings missing)
      const loanDays = user.branch.settings?.loanDuration || 14;
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + loanDays);

      // 5. Execute Status Updates
      await tx.bookCopy.update({
        where: { id: copy.id },
        data: { status: 'ISSUED' }
      });

      const record = await tx.borrowRecord.create({
        data: {
          userId: user.id,
          bookCopyId: copy.id,
          dueDate: dueDate,
          status: 'ACTIVE'
        }
      });

      return { message: 'Book issued successfully.', dueDate: record.dueDate };
    });
  }

  async returnBook(dto: ReturnBookDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Identify the physical copy
      const copy = await tx.bookCopy.findUnique({
        where: { barcode: dto.barcode }
      });

      if (!copy) throw new NotFoundException('Barcode not recognized.');

      // 2. Find the active borrow record for this specific copy
      const activeRecord = await tx.borrowRecord.findFirst({
        where: { bookCopyId: copy.id, status: 'ACTIVE' }
      });

      if (!activeRecord) {
        throw new BadRequestException('No active borrow record found for this book copy.');
      }

      // 3. Process the Return
      const returnDate = new Date();
      let recordStatus: 'RETURNED' | 'OVERDUE' = 'RETURNED';

      // Advanced: We flag it here; actual Fine generation can happen asynchronously or via a Cron job
      if (returnDate > activeRecord.dueDate) {
        recordStatus = 'OVERDUE';
      }

      await tx.borrowRecord.update({
        where: { id: activeRecord.id },
        data: { 
          status: recordStatus, 
          returnDate: returnDate 
        }
      });

      await tx.bookCopy.update({
        where: { id: copy.id },
        data: { status: 'AVAILABLE' }
      });

      return { 
        message: 'Book returned successfully.', 
        wasLate: recordStatus === 'OVERDUE' 
      };
    });
  }
}