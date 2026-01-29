import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../common/storage/storage.service';

import { CreateTemplateDto } from './dto/create-template.dto';
import { PatchTemplateDto } from './dto/patch-template.dto';

export type ApiTag = { id: string; name: string; slug: string };
export type ApiTemplate = {
  id: string;
  name: string;
  category: string;
  content_path: string | null;
  start_cell: string | null;
  created_at: string;
  updated_at: string;
  tags: ApiTag[];
};

@Injectable()
export class TemplatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private mapTemplate(t: any): ApiTemplate {
    return {
      id: t.id,
      name: t.name,
      category: t.category,
      content_path: t.contentPath ?? null,
      start_cell: t.startCell ?? null,
      created_at: (t.createdAt instanceof Date ? t.createdAt : new Date(t.createdAt)).toISOString(),
      updated_at: (t.updatedAt instanceof Date ? t.updatedAt : new Date(t.updatedAt)).toISOString(),
      tags: (t.tags ?? []).map((tt: any) => ({
        id: tt.tag.id,
        name: tt.tag.name,
        slug: tt.tag.slug,
      })),
    };
  }

  private async validateContentPath(contentPath: string) {
    if (!this.storage.isSafeContentPath(contentPath)) {
      throw new BadRequestException('Unsafe content_path');
    }
    const exists = await this.storage.exists(contentPath);
    if (!exists) {
      throw new BadRequestException('content_path does not exist');
    }
  }

  async create(dto: CreateTemplateDto): Promise<ApiTemplate> {
    // Enforce uniqueness on (name, category)
    const dup = await this.prisma.template.findFirst({
      where: { name: dto.name, category: dto.category },
      select: { id: true },
    });
    if (dup) {
      throw new BadRequestException('Template with same name & category already exists');
    }

    let contentPath: string | undefined = dto.content_path;

    if (dto.content !== undefined && dto.content !== null && !contentPath) {
      contentPath = await this.storage.writeContent(dto.content);
    }

    if (contentPath) {
      await this.validateContentPath(contentPath);
    }

    const created = await this.prisma.template.create({
      data: {
        name: dto.name,
        category: dto.category,
        contentPath: contentPath ?? null,
        startCell: dto.start_cell ?? null,
        tags:
          dto.tag_ids && dto.tag_ids.length
            ? {
                create: dto.tag_ids.map((tagId) => ({ tagId })),
              }
            : undefined,
      },
      include: { tags: { include: { tag: true } } },
    });

    return this.mapTemplate(created);
  }

  async list(params: {
    category?: string;
    q?: string;
    tag_ids?: string[];
    tags?: string[]; // slugs
    tag_mode?: 'all' | 'any';
  }): Promise<ApiTemplate[]> {
    const where: Prisma.TemplateWhereInput = {};

    if (params.category) where.category = params.category;
    if (params.q) {
      where.name = { contains: params.q, mode: 'insensitive' };
    }

    const tagMode = params.tag_mode ?? 'all';

    if (params.tag_ids?.length) {
      if (tagMode === 'any') {
        where.tags = { some: { tagId: { in: params.tag_ids } } };
      } else {
        // all: must contain every tagId
        where.AND = params.tag_ids.map((id) => ({
          tags: { some: { tagId: id } },
        }));
      }
    }

    if (params.tags?.length) {
      if (tagMode === 'any') {
        where.tags = { some: { tag: { slug: { in: params.tags } } } };
      } else {
        where.AND = params.tags.map((slug) => ({
          tags: { some: { tag: { slug } } },
        }));
      }
    }

    const items = await this.prisma.template.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: { tags: { include: { tag: true } } },
    });

    return items.map((t) => this.mapTemplate(t));
  }

  async get(id: string): Promise<ApiTemplate & { content: unknown | null }> {
    const tpl = await this.prisma.template.findUnique({
      where: { id },
      include: { tags: { include: { tag: true } } },
    });
    if (!tpl) throw new NotFoundException('Template not found');

    let content: unknown | null = null;
    if (tpl.contentPath) {
      const exists = await this.storage.exists(tpl.contentPath);
      if (exists) {
        content = await this.storage.readContent(tpl.contentPath);
      }
    }

    return { ...this.mapTemplate(tpl), content };
  }

  async patch(id: string, dto: PatchTemplateDto): Promise<ApiTemplate> {
    const existing = await this.prisma.template.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Template not found');

    if (dto.content_path) {
      await this.validateContentPath(dto.content_path);
    }

    // If changing name/category, keep uniqueness rule
    const nextName = dto.name ?? existing.name;
    const nextCategory = dto.category ?? existing.category;
    if (nextName !== existing.name || nextCategory !== existing.category) {
      const dup = await this.prisma.template.findFirst({
        where: {
          name: nextName,
          category: nextCategory,
          NOT: { id },
        },
        select: { id: true },
      });
      if (dup) {
        throw new BadRequestException('Template with same name & category already exists');
      }
    }

    const updated = await this.prisma.template.update({
      where: { id },
      data: {
        name: dto.name,
        category: dto.category,
        contentPath: dto.content_path,
        startCell: dto.start_cell,
        tags: dto.tag_ids
          ? {
              deleteMany: {},
              create: dto.tag_ids.map((tagId) => ({ tagId })),
            }
          : undefined,
      },
      include: { tags: { include: { tag: true } } },
    });

    return this.mapTemplate(updated);
  }

  async remove(id: string, deleteContent: boolean): Promise<{ ok: true }> {
    const tpl = await this.prisma.template.findUnique({ where: { id } });
    if (!tpl) throw new NotFoundException('Template not found');

    if (deleteContent && tpl.contentPath && this.storage.isSafeContentPath(tpl.contentPath)) {
      const exists = await this.storage.exists(tpl.contentPath);
      if (exists) {
        await this.storage.deleteContent(tpl.contentPath);
      }
    }

    await this.prisma.template.delete({ where: { id } });
    return { ok: true };
  }
}
