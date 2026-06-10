import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateReferrerDto {
  @ApiProperty({ example: 'Alice Nguyen' })
  @IsString()
  @IsNotEmpty({ message: 'Referrer name is required' })
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'alice@example.com' })
  @IsEmail({}, { message: 'A valid email address is required' })
  @MaxLength(255)
  email: string;
}
