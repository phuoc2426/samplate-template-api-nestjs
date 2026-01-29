import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, MaxLength } from 'class-validator';

export class PatchTemplateDto {
  @ApiPropertyOptional({ example: 'Công văn đề nghị...' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({ example: 'default' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @ApiPropertyOptional({ description: 'Relative path like template_contents/<uuid>.json' })
  @IsOptional()
  @IsString()
  content_path?: string;

  @ApiPropertyOptional({ example: 'A1' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  start_cell?: string;

  @ApiPropertyOptional({ type: [String], description: 'Replace tags for this template' })
  @IsOptional()
  @IsArray()
  tag_ids?: string[];
}
