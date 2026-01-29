import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';

import { CreateTemplateDto } from './dto/create-template.dto';
import { PatchTemplateDto } from './dto/patch-template.dto';
import { TemplatesService } from './templates.service';

function parseCsv(raw?: string): string[] | undefined {
  if (!raw) return undefined;
  return raw
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

function parseBoolean(raw: any, defaultValue: boolean): boolean {
  if (raw === undefined || raw === null || raw === '') return defaultValue;
  if (typeof raw === 'boolean') return raw;
  const s = String(raw).toLowerCase();
  if (['1', 'true', 'yes', 'y', 'on'].includes(s)) return true;
  if (['0', 'false', 'no', 'n', 'off'].includes(s)) return false;
  return defaultValue;
}

@ApiTags('templates')
@Controller()
export class TemplatesController {
  constructor(private readonly templates: TemplatesService) {}

  @Post('templates')
  async create(@Body() dto: CreateTemplateDto) {
    return this.templates.create(dto);
  }

  @Get('templates')
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'tag_ids', required: false, description: 'Comma-separated tag IDs' })
  @ApiQuery({ name: 'tags', required: false, description: 'Comma-separated tag slugs' })
  @ApiQuery({ name: 'tag_mode', required: false, enum: ['all', 'any'] })
  async list(
    @Query('category') category?: string,
    @Query('q') q?: string,
    @Query('tag_ids') tagIdsCsv?: string,
    @Query('tags') tagSlugsCsv?: string,
    @Query('tag_mode') tagMode?: 'all' | 'any',
  ) {
    return this.templates.list({
      category,
      q,
      tag_ids: parseCsv(tagIdsCsv),
      tags: parseCsv(tagSlugsCsv),
      tag_mode: tagMode,
    });
  }

  @Get('templates/:id')
  async get(@Param('id') id: string) {
    return this.templates.get(id);
  }

  @Patch('templates/:id')
  async patch(@Param('id') id: string, @Body() dto: PatchTemplateDto) {
    return this.templates.patch(id, dto);
  }

  @Delete('templates/:id')
  @ApiQuery({ name: 'delete_content', required: false, description: 'Default: true' })
  async remove(@Param('id') id: string, @Query('delete_content') deleteContent?: string) {
    const del = parseBoolean(deleteContent, true);
    return this.templates.remove(id, del);
  }
}
