import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) { }

  async findAll(): Promise<User[]> {
    try {
      return this.usersRepository.find();
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not retrieve users');
    }
  }

  async findOne(id: number): Promise<User> {
    try {
      const user = await this.usersRepository.findOne({ where: { id } });
      if (!user) {
        throw new NotFoundException(`User #${id} not found`);
      }
      return user;
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not retrieve the user');
    }
  }

  async create(createUserDto: CreateUserDto): Promise<User> {
    try {
      const user = this.usersRepository.create(createUserDto);
      return this.usersRepository.save(user);
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not create user');
    }
  }

  async remove(id: number): Promise<User> {
    try {
      const user = await this.findOne(id);
      await this.usersRepository.remove(user);
      return { ...user, id };
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not delete user');
    }
  }
}
