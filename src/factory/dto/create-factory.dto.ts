import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateFactoryDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  location?: string;
}