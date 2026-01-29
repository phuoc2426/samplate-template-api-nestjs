import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';

import { CreateTagDto } from './dto/create-tag.dto';
import { PatchTagDto } from './dto/patch-tag.dto';
import { TagsService } from './tags.service';

@ApiTags('tags')
@Controller()
export class TagsController {
  constructor(private readonly tags: TagsService) {}

  @Get('tags')
  @ApiQuery({ name: 'q', required: false })
  async search(@Query('q') q?: string) {
    return this.tags.search(q);
  }

  @Post('tags')
  async create(@Body() dto: CreateTagDto) {
    return this.tags.create(dto);
  }

  @Patch('tags/:id')
  async patch(@Param('id') id: string, @Body() dto: PatchTagDto) {
    return this.tags.patch(id, dto);
  }
}
