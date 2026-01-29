import { Body, Controller, Get, Query, Post, BadRequestException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsDefined } from 'class-validator';

import { StorageService } from '../common/storage/storage.service';

class CreateTemplateFileBody {
  // Keep flexible; Univer snapshot is a JSON object.
  @IsDefined()
  content: any;
}

@ApiTags('template-files')
@Controller()
export class TemplateFilesController {
  constructor(private readonly storage: StorageService) { }

  @Post('template-files')
  async create(@Body() body: CreateTemplateFileBody) {
    if (body === null || body === undefined || !('content' in body)) {
      throw new BadRequestException('Missing field: content');
    }
    const contentPath = await this.storage.writeContent(body.content);
    return { content_path: contentPath };
  }

  @Get('template-files')
  async read(@Query('path') relPath: string) {
    if (!relPath) {
      throw new BadRequestException('Missing query param: path');
    }
    if (!this.storage.isSafeContentPath(relPath)) {
      throw new BadRequestException('Unsafe content_path');
    }
    const content = await this.storage.readContent(relPath);
    return content;
  }
}
