import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SignupDto {
  @ApiProperty({ example: 'Bob Tran' })
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'bob@example.com' })
  @IsEmail({}, { message: 'A valid email address is required' })
  @MaxLength(255)
  email: string;
}
