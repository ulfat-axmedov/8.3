import { Test, TestingModule } from '@nestjs/testing';
import { FactoryController } from './factory.controller';
import { FactoryService } from './factory.service';
import { CreateFactoryDto } from './dto/create-factory.dto';
import { UpdateFactoryDto } from './dto/update-factory.dto';

describe('FactoryController', () => {
  let controller: FactoryController;
  let service: FactoryService;

  const mockFactory = {
    id: 1,
    name: 'Test Factory',
    location: 'Test Location',
    employees: []
  };

  const mockFactoryService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FactoryController],
      providers: [
        {
          provide: FactoryService,
          useValue: mockFactoryService,
        },
      ],
    }).compile();

    controller = module.get<FactoryController>(FactoryController);
    service = module.get<FactoryService>(FactoryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a factory', async () => {
      const createFactoryDto: CreateFactoryDto = {
        name: 'New Factory',
        location: 'New Location'
      };

      mockFactoryService.create.mockResolvedValue(mockFactory);

      const result = await controller.create(createFactoryDto);

      expect(service.create).toHaveBeenCalledWith(createFactoryDto);
      expect(result).toEqual(mockFactory);
    });
  });

  describe('findAll', () => {
    it('should return all factories', async () => {
      const factories = [mockFactory];
      mockFactoryService.findAll.mockResolvedValue(factories);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalled();
      expect(result).toEqual(factories);
    });
  });

  describe('findOne', () => {
    it('should return a factory by id', async () => {
      mockFactoryService.findOne.mockResolvedValue(mockFactory);

      const result = await controller.findOne('1');

      expect(service.findOne).toHaveBeenCalledWith(1);
      expect(result).toEqual(mockFactory);
    });
  });

  describe('update', () => {
    it('should update a factory', async () => {
      const updateFactoryDto: UpdateFactoryDto = {
        name: 'Updated Factory'
      };
      const updatedFactory = { ...mockFactory, ...updateFactoryDto };

      mockFactoryService.update.mockResolvedValue(updatedFactory);

      const result = await controller.update('1', updateFactoryDto);

      expect(service.update).toHaveBeenCalledWith(1, updateFactoryDto);
      expect(result).toEqual(updatedFactory);
    });
  });

  describe('remove', () => {
    it('should remove a factory', async () => {
      mockFactoryService.remove.mockResolvedValue(undefined);

      const result = await controller.remove('1');

      expect(service.remove).toHaveBeenCalledWith(1);
      expect(result).toBeUndefined();
    });
  });
});
