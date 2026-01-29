import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateTemplateDto {
  @ApiProperty({ example: 'Công văn đề nghị...' })
  @IsString()
  @MaxLength(200)
  name!: string;

  @ApiProperty({ example: 'default' })
  @IsString()
  @MaxLength(100)
  category!: string;

  @ApiPropertyOptional({ description: 'Relative path like template_contents/<uuid>.json' })
  @IsOptional()
  @IsString()
  content_path?: string;

  @ApiPropertyOptional({ description: 'Inline content JSON (workbook snapshot)' })
  @IsOptional()
  content?: any;

  @ApiPropertyOptional({ example: 'A1' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  start_cell?: string;

  @ApiPropertyOptional({ type: [String], description: 'Tag IDs (uuid strings)' })
  @IsOptional()
  @IsArray()
  tag_ids?: string[];
}
