import { Test, TestingModule } from '@nestjs/testing';
import { FactoryService } from './factory.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Factory } from './entities/factory.entity';
import { Repository } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
import { CreateFactoryDto } from './dto/create-factory.dto';
import { UpdateFactoryDto } from './dto/update-factory.dto';

describe('FactoryService', () => {
  let service: FactoryService;
  let repository: Repository<Factory>;

  const mockFactory = {
    id: 1,
    name: 'Test Factory',
    location: 'Test Location',
    employees: []
  };

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    merge: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FactoryService,
        {
          provide: getRepositoryToken(Factory),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<FactoryService>(FactoryService);
    repository = module.get<Repository<Factory>>(getRepositoryToken(Factory));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new factory', async () => {
      const createFactoryDto: CreateFactoryDto = {
        name: 'New Factory',
        location: 'New Location'
      };

      mockRepository.create.mockReturnValue(mockFactory);
      mockRepository.save.mockResolvedValue(mockFactory);

      const result = await service.create(createFactoryDto);

      expect(mockRepository.create).toHaveBeenCalledWith(createFactoryDto);
      expect(mockRepository.save).toHaveBeenCalledWith(mockFactory);
      expect(result).toEqual(mockFactory);
    });
  });

  describe('findAll', () => {
    it('should return an array of factories', async () => {
      const factories = [mockFactory];
      mockRepository.find.mockResolvedValue(factories);

      const result = await service.findAll();

      expect(mockRepository.find).toHaveBeenCalled();
      expect(result).toEqual(factories);
    });
  });

  describe('findOne', () => {
    it('should return a factory by id', async () => {
      mockRepository.findOne.mockResolvedValue(mockFactory);

      const result = await service.findOne(1);

      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result).toEqual(mockFactory);
    });

    it('should throw NotFoundException when factory not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(
        new NotFoundException('Factory with ID "999" not found')
      );
    });
  });

  describe('update', () => {
    it('should update a factory', async () => {
      const updateFactoryDto: UpdateFactoryDto = {
        name: 'Updated Factory'
      };

      const updatedFactory = { ...mockFactory, ...updateFactoryDto };

      mockRepository.findOne.mockResolvedValue(mockFactory);
      mockRepository.merge.mockReturnValue(updatedFactory);
      mockRepository.save.mockResolvedValue(updatedFactory);

      const result = await service.update(1, updateFactoryDto);

      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(mockRepository.merge).toHaveBeenCalledWith(mockFactory, updateFactoryDto);
      expect(mockRepository.save).toHaveBeenCalledWith(updatedFactory);
      expect(result).toEqual(updatedFactory);
    });

    it('should throw NotFoundException when factory not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.update(999, {})).rejects.toThrow(
        new NotFoundException('Factory with ID "999" not found')
      );
    });
  });

  describe('remove', () => {
    it('should remove a factory', async () => {
      mockRepository.delete.mockResolvedValue({ affected: 1 });

      await service.remove(1);

      expect(mockRepository.delete).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when factory not found', async () => {
      mockRepository.delete.mockResolvedValue({ affected: 0 });

      await expect(service.remove(999)).rejects.toThrow(
        new NotFoundException('Factory with ID "999" not found')
      );
    });
  });
});
