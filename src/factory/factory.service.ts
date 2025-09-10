import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateFactoryDto } from './dto/create-factory.dto';
import { UpdateFactoryDto } from './dto/update-factory.dto';
import { Factory } from './entities/factory.entity';

@Injectable()
export class FactoryService {
  constructor(
    @InjectRepository(Factory)
    private factoryRepository: Repository<Factory>,
  ) {}

  async create(createFactoryDto: CreateFactoryDto){
    const factory = this.factoryRepository.create(createFactoryDto);
    return this.factoryRepository.save(factory);
  }

  async findAll() {
    return this.factoryRepository.find();
  }

  async findOne(id: number){
    const factory = await this.factoryRepository.findOne({ where: { id } });
    if (!factory) {
      throw new NotFoundException(`Factory with ID "${id}" not found`);
    }
    return factory;
  }

  async update(id: number, updateFactoryDto: UpdateFactoryDto){
    const factory = await this.findOne(id);
    this.factoryRepository.merge(factory, updateFactoryDto);
    return this.factoryRepository.save(factory);
  }

  async remove(id: number) {
    const result = await this.factoryRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Factory with ID "${id}" not found`);
    }
  }
}
