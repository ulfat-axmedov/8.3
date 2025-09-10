import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FactoryModule } from '../../src/factory/factory.module';
import { Factory } from '../../src/factory/entities/factory.entity';
import { FactoryService } from '../../src/factory/factory.service';
import { CreateFactoryDto } from '../../src/factory/dto/create-factory.dto';
import { UpdateFactoryDto } from '../../src/factory/dto/update-factory.dto';
import { NotFoundException } from '@nestjs/common';

describe('Factory Integration Tests', () => {
  let app: INestApplication;
  let factoryService: FactoryService;
  let factoryRepository: Repository<Factory>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [Factory],
          synchronize: true,
          dropSchema: true,
        }),
        FactoryModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    factoryService = moduleFixture.get<FactoryService>(FactoryService);
    factoryRepository = moduleFixture.get<Repository<Factory>>(getRepositoryToken(Factory));
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await factoryRepository.clear();
  });

  describe('Factory Service Integration', () => {
    it('should create a factory and persist to database', async () => {
      const createFactoryDto: CreateFactoryDto = {
        name: 'Test Factory',
        location: 'Test Location'
      };

      const createdFactory = await factoryService.create(createFactoryDto);

      expect(createdFactory).toBeDefined();
      expect(createdFactory.id).toBeDefined();
      expect(createdFactory.name).toBe(createFactoryDto.name);
      expect(createdFactory.location).toBe(createFactoryDto.location);

      // Verify it's actually in the database
      const foundFactory = await factoryRepository.findOne({ where: { id: createdFactory.id } });
      expect(foundFactory).toBeDefined();
      expect(foundFactory.name).toBe(createFactoryDto.name);
    });

    it('should find all factories from database', async () => {
      // Create test data
      const factory1 = await factoryRepository.save({
        name: 'Factory 1',
        location: 'Location 1'
      });
      const factory2 = await factoryRepository.save({
        name: 'Factory 2',
        location: 'Location 2'
      });

      const factories = await factoryService.findAll();

      expect(factories).toHaveLength(2);
      expect(factories.map(f => f.id)).toContain(factory1.id);
      expect(factories.map(f => f.id)).toContain(factory2.id);
    });

    it('should find one factory by id from database', async () => {
      const savedFactory = await factoryRepository.save({
        name: 'Test Factory',
        location: 'Test Location'
      });

      const foundFactory = await factoryService.findOne(savedFactory.id);

      expect(foundFactory).toBeDefined();
      expect(foundFactory.id).toBe(savedFactory.id);
      expect(foundFactory.name).toBe(savedFactory.name);
    });

    it('should throw NotFoundException when factory not found', async () => {
      await expect(factoryService.findOne(999)).rejects.toThrow(NotFoundException);
    });

    it('should update factory in database', async () => {
      const savedFactory = await factoryRepository.save({
        name: 'Original Factory',
        location: 'Original Location'
      });

      const updateFactoryDto: UpdateFactoryDto = {
        name: 'Updated Factory'
      };

      const updatedFactory = await factoryService.update(savedFactory.id, updateFactoryDto);

      expect(updatedFactory.name).toBe('Updated Factory');
      expect(updatedFactory.location).toBe('Original Location'); // Should remain unchanged

      // Verify in database
      const foundFactory = await factoryRepository.findOne({ where: { id: savedFactory.id } });
      expect(foundFactory.name).toBe('Updated Factory');
    });

    it('should remove factory from database', async () => {
      const savedFactory = await factoryRepository.save({
        name: 'Factory to Delete',
        location: 'Delete Location'
      });

      await factoryService.remove(savedFactory.id);

      // Verify it's removed from database
      const foundFactory = await factoryRepository.findOne({ where: { id: savedFactory.id } });
      expect(foundFactory).toBeNull();
    });

    it('should throw NotFoundException when trying to remove non-existent factory', async () => {
      await expect(factoryService.remove(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('Database Constraints and Relationships', () => {
    it('should handle factory creation with minimal data', async () => {
      const createFactoryDto: CreateFactoryDto = {
        name: 'Minimal Factory'
      };

      const createdFactory = await factoryService.create(createFactoryDto);

      expect(createdFactory).toBeDefined();
      expect(createdFactory.name).toBe('Minimal Factory');
      expect(createdFactory.location).toBeUndefined();
    });

    it('should handle concurrent factory operations', async () => {
      const createPromises = Array.from({ length: 5 }, (_, i) =>
        factoryService.create({
          name: `Concurrent Factory ${i}`,
          location: `Location ${i}`
        })
      );

      const createdFactories = await Promise.all(createPromises);

      expect(createdFactories).toHaveLength(5);
      createdFactories.forEach((factory, index) => {
        expect(factory.name).toBe(`Concurrent Factory ${index}`);
      });

      // Verify all are in database
      const allFactories = await factoryService.findAll();
      expect(allFactories).toHaveLength(5);
    });
  });
});