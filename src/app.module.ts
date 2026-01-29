import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { PrismaModule } from './prisma/prisma.module';
import { StorageModule } from './common/storage/storage.module';
import { TemplateFilesModule } from './template-files/template-files.module';
import { TemplatesModule } from './templates/templates.module';
import { TagsModule } from './tags/tags.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    StorageModule,
    TemplateFilesModule,
    TemplatesModule,
    TagsModule,
  ],
})
export class AppModule {}
