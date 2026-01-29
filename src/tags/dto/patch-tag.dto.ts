import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class PatchTagDto {
  @ApiPropertyOptional({ example: 'Công văn' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  name?: string;
}
