import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/utils/slugify';

import { CreateTagDto } from './dto/create-tag.dto';
import { PatchTagDto } from './dto/patch-tag.dto';

export type ApiTag = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
};

@Injectable()
export class TagsService {
  constructor(private readonly prisma: PrismaService) {}

  private map(t: any): ApiTag {
    return {
      id: t.id,
      name: t.name,
      slug: t.slug,
      created_at: (t.createdAt instanceof Date ? t.createdAt : new Date(t.createdAt)).toISOString(),
      updated_at: (t.updatedAt instanceof Date ? t.updatedAt : new Date(t.updatedAt)).toISOString(),
    };
  }

  private async resolveSlugCollision(base: string, excludeId?: string): Promise<string> {
    let s = base;
    let i = 2;
    while (true) {
      const existing = await this.prisma.tag.findUnique({ where: { slug: s }, select: { id: true } });
      if (!existing) return s;
      if (excludeId && existing.id === excludeId) return s;
      s = `${base}-${i}`;
      i += 1;
      if (i > 999) {
        throw new BadRequestException('Cannot generate unique slug');
      }
    }
  }

  async search(q?: string): Promise<ApiTag[]> {
    const query = (q ?? '').trim();
    if (!query) {
      const items = await this.prisma.tag.findMany({ orderBy: { updatedAt: 'desc' }, take: 50 });
      return items.map((t) => this.map(t));
    }

    const qSlug = slugify(query);
    const items = await this.prisma.tag.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          qSlug ? { slug: { contains: qSlug } } : undefined,
        ].filter(Boolean) as any,
      },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });

    return items.map((t) => this.map(t));
  }

  async create(dto: CreateTagDto): Promise<ApiTag> {
    const name = (dto.name ?? '').trim();
    if (!name) throw new BadRequestException('Tag name is required');

    const baseSlug = slugify(name);
    if (!baseSlug) throw new BadRequestException('Cannot slugify tag name');

    const existing = await this.prisma.tag.findUnique({ where: { slug: baseSlug } });
    if (existing) return this.map(existing);

    const uniqueSlug = await this.resolveSlugCollision(baseSlug);
    const created = await this.prisma.tag.create({ data: { name, slug: uniqueSlug } });
    return this.map(created);
  }

  async patch(id: string, dto: PatchTagDto): Promise<ApiTag> {
    const existing = await this.prisma.tag.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Tag not found');

    if (dto.name === undefined) {
      return this.map(existing);
    }

    const name = (dto.name ?? '').trim();
    if (!name) throw new BadRequestException('Tag name is required');

    const baseSlug = slugify(name);
    if (!baseSlug) throw new BadRequestException('Cannot slugify tag name');

    const uniqueSlug = await this.resolveSlugCollision(baseSlug, id);

    const updated = await this.prisma.tag.update({
      where: { id },
      data: { name, slug: uniqueSlug },
    });

    return this.map(updated);
  }
}
