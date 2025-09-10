import { Test, TestingModule } from '@nestjs/testing';
import { FactoryService } from './factory.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Factory } from './entities/factory.entity';
import { Repository } from 'typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { CreateFactoryDto } from './dto/create-factory.dto';
import { UpdateFactoryDto } from './dto/update-factory.dto';

describe('FactoryService - Enhanced Tests', () => {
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
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
    findAndCount: jest.fn(),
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

  describe('create - Advanced Validation', () => {
    it('should handle creating factory with minimal required data', async () => {
      const createFactoryDto: CreateFactoryDto = {
        name: 'Minimal Factory'
        // location is optional
      };

      mockRepository.create.mockReturnValue({ ...mockFactory, ...createFactoryDto });
      mockRepository.save.mockResolvedValue({ ...mockFactory, ...createFactoryDto });

      const result = await service.create(createFactoryDto);

      expect(result.name).toBe('Minimal Factory');
      expect(mockRepository.create).toHaveBeenCalledWith(createFactoryDto);
    });

    it('should handle creating factory with very long name', async () => {
      const longName = 'A'.repeat(500);
      const createFactoryDto: CreateFactoryDto = {
        name: longName,
        location: 'Test Location'
      };

      mockRepository.create.mockReturnValue({ ...mockFactory, name: longName });
      mockRepository.save.mockResolvedValue({ ...mockFactory, name: longName });

      const result = await service.create(createFactoryDto);

      expect(result.name).toBe(longName);
    });

    it('should handle creating factory with special characters', async () => {
      const createFactoryDto: CreateFactoryDto = {
        name: 'Factory & Co. (Ltd.) - Main Branch',
        location: 'São Paulo, Brazil'
      };

      mockRepository.create.mockReturnValue({ ...mockFactory, ...createFactoryDto });
      mockRepository.save.mockResolvedValue({ ...mockFactory, ...createFactoryDto });

      const result = await service.create(createFactoryDto);

      expect(result.name).toBe(createFactoryDto.name);
      expect(result.location).toBe(createFactoryDto.location);
    });

    it('should handle creating factory with unicode characters', async () => {
      const createFactoryDto: CreateFactoryDto = {
        name: '北京工厂',
        location: '中国北京市'
      };

      mockRepository.create.mockReturnValue({ ...mockFactory, ...createFactoryDto });
      mockRepository.save.mockResolvedValue({ ...mockFactory, ...createFactoryDto });

      const result = await service.create(createFactoryDto);

      expect(result.name).toBe(createFactoryDto.name);
      expect(result.location).toBe(createFactoryDto.location);
    });

    it('should handle database constraint violations', async () => {
      const createFactoryDto: CreateFactoryDto = {
        name: 'Duplicate Factory',
        location: 'Test Location'
      };

      mockRepository.create.mockReturnValue(mockFactory);
      mockRepository.save.mockRejectedValue(new Error('UNIQUE constraint failed'));

      await expect(service.create(createFactoryDto)).rejects.toThrow('UNIQUE constraint failed');
    });

    it('should handle database connection failures', async () => {
      const createFactoryDto: CreateFactoryDto = {
        name: 'Test Factory',
        location: 'Test Location'
      };

      mockRepository.create.mockReturnValue(mockFactory);
      mockRepository.save.mockRejectedValue(new Error('Connection timeout'));

      await expect(service.create(createFactoryDto)).rejects.toThrow('Connection timeout');
    });
  });

  describe('findAll - Performance and Edge Cases', () => {
    it('should handle empty database', async () => {
      mockRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
      expect(mockRepository.find).toHaveBeenCalled();
    });

    it('should handle large datasets efficiently', async () => {
      const largeDataset = Array.from({ length: 10000 }, (_, i) => ({
        ...mockFactory,
        id: i + 1,
        name: `Factory ${i + 1}`
      }));

      mockRepository.find.mockResolvedValue(largeDataset);

      const startTime = Date.now();
      const result = await service.findAll();
      const endTime = Date.now();

      expect(result).toHaveLength(10000);
      expect(endTime - startTime).toBeLessThan(100); // Should be fast
    });

    it('should handle database query timeout', async () => {
      mockRepository.find.mockRejectedValue(new Error('Query timeout exceeded'));

      await expect(service.findAll()).rejects.toThrow('Query timeout exceeded');
    });

    it('should handle corrupted data gracefully', async () => {
      const corruptedData = [
        mockFactory,
        { id: 2, name: null, location: 'Valid Location' }, // null name
        { id: 3, name: 'Valid Factory', location: undefined } // undefined location
      ];

      mockRepository.find.mockResolvedValue(corruptedData);

      const result = await service.findAll();

      expect(result).toHaveLength(3);
      expect(result[1].name).toBeNull();
      expect(result[2].location).toBeUndefined();
    });
  });

  describe('findOne - Comprehensive Error Handling', () => {
    it('should handle negative IDs', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(-1)).rejects.toThrow(
        new NotFoundException('Factory with ID "-1" not found')
      );
    });

    it('should handle zero ID', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(0)).rejects.toThrow(
        new NotFoundException('Factory with ID "0" not found')
      );
    });

    it('should handle extremely large IDs', async () => {
      const largeId = Number.MAX_SAFE_INTEGER;
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(largeId)).rejects.toThrow(
        new NotFoundException(`Factory with ID "${largeId}" not found`)
      );
    });

    it('should handle floating point IDs', async () => {
      const floatId = 1.5;
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(floatId)).rejects.toThrow(
        new NotFoundException(`Factory with ID "${floatId}" not found`)
      );
    });

    it('should handle database connection issues during findOne', async () => {
      mockRepository.findOne.mockRejectedValue(new Error('Database connection lost'));

      await expect(service.findOne(1)).rejects.toThrow('Database connection lost');
    });

    it('should return factory when found', async () => {
      mockRepository.findOne.mockResolvedValue(mockFactory);

      const result = await service.findOne(1);

      expect(result).toEqual(mockFactory);
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });

  describe('update - Complex Scenarios', () => {
    it('should handle partial updates', async () => {
      const updateFactoryDto: UpdateFactoryDto = {
        name: 'Updated Factory Name'
        // location not provided
      };

      const updatedFactory = { ...mockFactory, name: updateFactoryDto.name };

      mockRepository.findOne.mockResolvedValue(mockFactory);
      mockRepository.merge.mockReturnValue(updatedFactory);
      mockRepository.save.mockResolvedValue(updatedFactory);

      const result = await service.update(1, updateFactoryDto);

      expect(result.name).toBe('Updated Factory Name');
      expect(result.location).toBe(mockFactory.location); // Should remain unchanged
    });

    it('should handle empty update object', async () => {
      const updateFactoryDto: UpdateFactoryDto = {};

      mockRepository.findOne.mockResolvedValue(mockFactory);
      mockRepository.merge.mockReturnValue(mockFactory);
      mockRepository.save.mockResolvedValue(mockFactory);

      const result = await service.update(1, updateFactoryDto);

      expect(result).toEqual(mockFactory);
    });

    it('should handle updating to same values', async () => {
      const updateFactoryDto: UpdateFactoryDto = {
        name: mockFactory.name,
        location: mockFactory.location
      };

      mockRepository.findOne.mockResolvedValue(mockFactory);
      mockRepository.merge.mockReturnValue(mockFactory);
      mockRepository.save.mockResolvedValue(mockFactory);

      const result = await service.update(1, updateFactoryDto);

      expect(result).toEqual(mockFactory);
    });

    it('should handle concurrent updates (optimistic locking)', async () => {
      const updateFactoryDto: UpdateFactoryDto = {
        name: 'Concurrently Updated Factory'
      };

      mockRepository.findOne.mockResolvedValue(mockFactory);
      mockRepository.merge.mockReturnValue({ ...mockFactory, ...updateFactoryDto });
      mockRepository.save.mockRejectedValue(new Error('Optimistic lock exception'));

      await expect(service.update(1, updateFactoryDto)).rejects.toThrow('Optimistic lock exception');
    });

    it('should handle updating non-existent factory', async () => {
      const updateFactoryDto: UpdateFactoryDto = {
        name: 'Updated Factory'
      };

      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.update(999, updateFactoryDto)).rejects.toThrow(
        new NotFoundException('Factory with ID "999" not found')
      );
    });

    it('should handle constraint violations during update', async () => {
      const updateFactoryDto: UpdateFactoryDto = {
        name: 'Duplicate Name'
      };

      mockRepository.findOne.mockResolvedValue(mockFactory);
      mockRepository.merge.mockReturnValue({ ...mockFactory, ...updateFactoryDto });
      mockRepository.save.mockRejectedValue(new Error('UNIQUE constraint failed'));

      await expect(service.update(1, updateFactoryDto)).rejects.toThrow('UNIQUE constraint failed');
    });
  });

  describe('remove - Comprehensive Deletion Tests', () => {
    it('should successfully remove existing factory', async () => {
      mockRepository.delete.mockResolvedValue({ affected: 1 });

      await expect(service.remove(1)).resolves.toBeUndefined();
      expect(mockRepository.delete).toHaveBeenCalledWith(1);
    });

    it('should handle removing non-existent factory', async () => {
      mockRepository.delete.mockResolvedValue({ affected: 0 });

      await expect(service.remove(999)).rejects.toThrow(
        new NotFoundException('Factory with ID "999" not found')
      );
    });

    it('should handle foreign key constraint violations', async () => {
      mockRepository.delete.mockRejectedValue(new Error('Foreign key constraint violation'));

      await expect(service.remove(1)).rejects.toThrow('Foreign key constraint violation');
    });

    it('should handle database connection issues during delete', async () => {
      mockRepository.delete.mockRejectedValue(new Error('Connection lost'));

      await expect(service.remove(1)).rejects.toThrow('Connection lost');
    });

    it('should handle multiple affected rows (should not happen but test anyway)', async () => {
      mockRepository.delete.mockResolvedValue({ affected: 2 });

      // Should still succeed even if multiple rows affected
      await expect(service.remove(1)).resolves.toBeUndefined();
    });

    it('should handle negative IDs in delete', async () => {
      mockRepository.delete.mockResolvedValue({ affected: 0 });

      await expect(service.remove(-1)).rejects.toThrow(
        new NotFoundException('Factory with ID "-1" not found')
      );
    });
  });

  describe('Performance and Stress Tests', () => {
    it('should handle rapid successive operations', async () => {
      mockRepository.findOne.mockResolvedValue(mockFactory);
      mockRepository.merge.mockReturnValue(mockFactory);
      mockRepository.save.mockResolvedValue(mockFactory);

      const startTime = Date.now();
      
      const promises = Array.from({ length: 100 }, (_, i) =>
        service.update(1, { name: `Factory ${i}` })
      );

      await Promise.all(promises);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(1000); // Should complete quickly
    });

    it('should not leak memory during bulk operations', async () => {
      const initialMemory = process.memoryUsage().heapUsed;

      mockRepository.find.mockResolvedValue([mockFactory]);

      // Perform many read operations
      for (let i = 0; i < 1000; i++) {
        await service.findAll();
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be minimal
      expect(memoryIncrease).toBeLessThan(5 * 1024 * 1024); // Less than 5MB
    });

    it('should handle creating many factories concurrently', async () => {
      mockRepository.create.mockReturnValue(mockFactory);
      mockRepository.save.mockResolvedValue(mockFactory);

      const startTime = Date.now();
      
      const promises = Array.from({ length: 50 }, (_, i) =>
        service.create({
          name: `Concurrent Factory ${i}`,
          location: `Location ${i}`
        })
      );

      const results = await Promise.all(promises);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(results).toHaveLength(50);
      expect(duration).toBeLessThan(2000); // Should complete in reasonable time
    });
  });

  describe('Security and Data Integrity Tests', () => {
    it('should handle SQL injection attempts in factory name', async () => {
      const maliciousDto: CreateFactoryDto = {
        name: "'; DROP TABLE factories; --",
        location: 'Malicious Location'
      };

      mockRepository.create.mockReturnValue({ ...mockFactory, ...maliciousDto });
      mockRepository.save.mockResolvedValue({ ...mockFactory, ...maliciousDto });

      const result = await service.create(maliciousDto);

      // Should treat as regular string
      expect(result.name).toBe(maliciousDto.name);
    });

    it('should handle XSS attempts in factory data', async () => {
      const xssDto: CreateFactoryDto = {
        name: '<script>alert("XSS")</script>',
        location: '<img src=x onerror=alert("XSS")>'
      };

      mockRepository.create.mockReturnValue({ ...mockFactory, ...xssDto });
      mockRepository.save.mockResolvedValue({ ...mockFactory, ...xssDto });

      const result = await service.create(xssDto);

      // Should store as-is, sanitization happens at presentation layer
      expect(result.name).toBe(xssDto.name);
      expect(result.location).toBe(xssDto.location);
    });

    it('should handle null byte injection attempts', async () => {
      const nullByteDto: CreateFactoryDto = {
        name: 'Factory\0Name',
        location: 'Location\0Test'
      };

      mockRepository.create.mockReturnValue({ ...mockFactory, ...nullByteDto });
      mockRepository.save.mockResolvedValue({ ...mockFactory, ...nullByteDto });

      const result = await service.create(nullByteDto);

      expect(result.name).toBe(nullByteDto.name);
      expect(result.location).toBe(nullByteDto.location);
    });
  });

  describe('Data Consistency and Transaction Tests', () => {
    it('should maintain data consistency during failed operations', async () => {
      const createFactoryDto: CreateFactoryDto = {
        name: 'Test Factory',
        location: 'Test Location'
      };

      mockRepository.create.mockReturnValue(mockFactory);
      mockRepository.save.mockRejectedValue(new Error('Transaction rolled back'));

      await expect(service.create(createFactoryDto)).rejects.toThrow('Transaction rolled back');
      
      // Verify no side effects
      expect(mockRepository.create).toHaveBeenCalledWith(createFactoryDto);
    });

    it('should handle database deadlocks gracefully', async () => {
      const updateFactoryDto: UpdateFactoryDto = {
        name: 'Updated Factory'
      };

      mockRepository.findOne.mockResolvedValue(mockFactory);
      mockRepository.merge.mockReturnValue({ ...mockFactory, ...updateFactoryDto });
      mockRepository.save.mockRejectedValue(new Error('Deadlock detected'));

      await expect(service.update(1, updateFactoryDto)).rejects.toThrow('Deadlock detected');
    });
  });
});