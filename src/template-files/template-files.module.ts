import { Module } from '@nestjs/common';
import { TemplateFilesController } from './template-files.controller';

@Module({
  controllers: [TemplateFilesController],
})
export class TemplateFilesModule {}
