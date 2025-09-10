import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Factory } from '../src/factory/entities/factory.entity';
import { Employee } from '../src/employee/entities/employee.entity';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('Factory and Employee API (e2e)', () => {
  let app: INestApplication<App>;
  let factoryRepository: Repository<Factory>;
  let employeeRepository: Repository<Employee>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [Factory, Employee],
          synchronize: true,
          dropSchema: true,
        }),
        AppModule,
      ],
    })
      .overrideModule(AppModule)
      .useModule(
        Test.createTestingModule({
          imports: [
            TypeOrmModule.forRoot({
              type: 'sqlite',
              database: ':memory:',
              entities: [Factory, Employee],
              synchronize: true,
              dropSchema: true,
            }),
            AppModule,
          ],
        }).compile()
      )
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    factoryRepository = moduleFixture.get<Repository<Factory>>(getRepositoryToken(Factory));
    employeeRepository = moduleFixture.get<Repository<Employee>>(getRepositoryToken(Employee));
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await employeeRepository.clear();
    await factoryRepository.clear();
  });

  describe('App Root', () => {
    it('/ (GET)', () => {
      return request(app.getHttpServer())
        .get('/')
        .expect(200)
        .expect('Hello World!');
    });
  });

  describe('Factory API Endpoints', () => {
    describe('POST /factory', () => {
      it('should create a new factory', async () => {
        const createFactoryDto = {
          name: 'Test Factory',
          location: 'Test Location'
        };

        const response = await request(app.getHttpServer())
          .post('/factory')
          .send(createFactoryDto)
          .expect(201);

        expect(response.body).toMatchObject({
          id: expect.any(Number),
          name: createFactoryDto.name,
          location: createFactoryDto.location
        });
      });

      it('should create factory with minimal data', async () => {
        const createFactoryDto = {
          name: 'Minimal Factory'
        };

        const response = await request(app.getHttpServer())
          .post('/factory')
          .send(createFactoryDto)
          .expect(201);

        expect(response.body).toMatchObject({
          id: expect.any(Number),
          name: createFactoryDto.name
        });
      });
    });

    describe('GET /factory', () => {
      it('should return empty array when no factories exist', async () => {
        const response = await request(app.getHttpServer())
          .get('/factory')
          .expect(200);

        expect(response.body).toEqual([]);
      });

      it('should return all factories', async () => {
        // Create test data
        const factory1 = await factoryRepository.save({
          name: 'Factory 1',
          location: 'Location 1'
        });
        const factory2 = await factoryRepository.save({
          name: 'Factory 2',
          location: 'Location 2'
        });

        const response = await request(app.getHttpServer())
          .get('/factory')
          .expect(200);

        expect(response.body).toHaveLength(2);
        expect(response.body).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ id: factory1.id, name: factory1.name }),
            expect.objectContaining({ id: factory2.id, name: factory2.name })
          ])
        );
      });
    });

    describe('GET /factory/:id', () => {
      it('should return a factory by id', async () => {
        const factory = await factoryRepository.save({
          name: 'Test Factory',
          location: 'Test Location'
        });

        const response = await request(app.getHttpServer())
          .get(`/factory/${factory.id}`)
          .expect(200);

        expect(response.body).toMatchObject({
          id: factory.id,
          name: factory.name,
          location: factory.location
        });
      });

      it('should return 404 when factory not found', async () => {
        const response = await request(app.getHttpServer())
          .get('/factory/999')
          .expect(404);

        expect(response.body.message).toContain('Factory with ID "999" not found');
      });
    });

    describe('PATCH /factory/:id', () => {
      it('should update a factory', async () => {
        const factory = await factoryRepository.save({
          name: 'Original Factory',
          location: 'Original Location'
        });

        const updateData = {
          name: 'Updated Factory'
        };

        const response = await request(app.getHttpServer())
          .patch(`/factory/${factory.id}`)
          .send(updateData)
          .expect(200);

        expect(response.body).toMatchObject({
          id: factory.id,
          name: updateData.name,
          location: factory.location // Should remain unchanged
        });
      });

      it('should return 404 when updating non-existent factory', async () => {
        const response = await request(app.getHttpServer())
          .patch('/factory/999')
          .send({ name: 'Updated Factory' })
          .expect(404);

        expect(response.body.message).toContain('Factory with ID "999" not found');
      });
    });

    describe('DELETE /factory/:id', () => {
      it('should delete a factory', async () => {
        const factory = await factoryRepository.save({
          name: 'Factory to Delete',
          location: 'Delete Location'
        });

        await request(app.getHttpServer())
          .delete(`/factory/${factory.id}`)
          .expect(200);

        // Verify it's deleted
        const foundFactory = await factoryRepository.findOne({ where: { id: factory.id } });
        expect(foundFactory).toBeNull();
      });

      it('should return 404 when deleting non-existent factory', async () => {
        const response = await request(app.getHttpServer())
          .delete('/factory/999')
          .expect(404);

        expect(response.body.message).toContain('Factory with ID "999" not found');
      });
    });
  });

  describe('Employee API Endpoints', () => {
    let testFactory: Factory;

    beforeEach(async () => {
      testFactory = await factoryRepository.save({
        name: 'Test Factory',
        location: 'Test Location'
      });
    });

    describe('POST /employee', () => {
      it('should create a new employee', async () => {
        const createEmployeeDto = {
          fullName: 'John Doe',
          position: 'Developer',
          factoryId: testFactory.id
        };

        const response = await request(app.getHttpServer())
          .post('/employee')
          .send(createEmployeeDto)
          .expect(201);

        expect(response.body).toMatchObject({
          id: expect.any(Number),
          fullName: createEmployeeDto.fullName,
          position: createEmployeeDto.position,
          factory: expect.objectContaining({
            id: testFactory.id,
            name: testFactory.name
          })
        });
      });

      it('should return 404 when creating employee with non-existent factory', async () => {
        const createEmployeeDto = {
          fullName: 'John Doe',
          position: 'Developer',
          factoryId: 999
        };

        const response = await request(app.getHttpServer())
          .post('/employee')
          .send(createEmployeeDto)
          .expect(404);

        expect(response.body.message).toContain('Factory with ID "999" not found');
      });
    });

    describe('GET /employee', () => {
      it('should return empty array when no employees exist', async () => {
        const response = await request(app.getHttpServer())
          .get('/employee')
          .expect(200);

        expect(response.body).toEqual([]);
      });

      it('should return all employees with factory relations', async () => {
        // Create test data
        const employee1 = await employeeRepository.save({
          fullName: 'Employee 1',
          position: 'Position 1',
          factory: testFactory
        });
        const employee2 = await employeeRepository.save({
          fullName: 'Employee 2',
          position: 'Position 2',
          factory: testFactory
        });

        const response = await request(app.getHttpServer())
          .get('/employee')
          .expect(200);

        expect(response.body).toHaveLength(2);
        expect(response.body).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              id: employee1.id,
              fullName: employee1.fullName,
              factory: expect.objectContaining({ id: testFactory.id })
            }),
            expect.objectContaining({
              id: employee2.id,
              fullName: employee2.fullName,
              factory: expect.objectContaining({ id: testFactory.id })
            })
          ])
        );
      });
    });

    describe('GET /employee/:id', () => {
      it('should return an employee by id with factory relation', async () => {
        const employee = await employeeRepository.save({
          fullName: 'Test Employee',
          position: 'Test Position',
          factory: testFactory
        });

        const response = await request(app.getHttpServer())
          .get(`/employee/${employee.id}`)
          .expect(200);

        expect(response.body).toMatchObject({
          id: employee.id,
          fullName: employee.fullName,
          position: employee.position,
          factory: expect.objectContaining({
            id: testFactory.id,
            name: testFactory.name
          })
        });
      });

      it('should return 404 when employee not found', async () => {
        const response = await request(app.getHttpServer())
          .get('/employee/999')
          .expect(404);

        expect(response.body.message).toContain('Employee with ID "999" not found');
      });
    });

    describe('PATCH /employee/:id', () => {
      it('should update an employee', async () => {
        const employee = await employeeRepository.save({
          fullName: 'Original Employee',
          position: 'Original Position',
          factory: testFactory
        });

        const updateData = {
          fullName: 'Updated Employee'
        };

        const response = await request(app.getHttpServer())
          .patch(`/employee/${employee.id}`)
          .send(updateData)
          .expect(200);

        expect(response.body).toMatchObject({
          id: employee.id,
          fullName: updateData.fullName,
          position: employee.position, // Should remain unchanged
          factory: expect.objectContaining({ id: testFactory.id })
        });
      });

      it('should update employee factory relationship', async () => {
        const newFactory = await factoryRepository.save({
          name: 'New Factory',
          location: 'New Location'
        });

        const employee = await employeeRepository.save({
          fullName: 'Test Employee',
          position: 'Test Position',
          factory: testFactory
        });

        const updateData = {
          factoryId: newFactory.id
        };

        const response = await request(app.getHttpServer())
          .patch(`/employee/${employee.id}`)
          .send(updateData)
          .expect(200);

        expect(response.body.factory.id).toBe(newFactory.id);
      });

      it('should return 404 when updating with non-existent factory', async () => {
        const employee = await employeeRepository.save({
          fullName: 'Test Employee',
          position: 'Test Position',
          factory: testFactory
        });

        const response = await request(app.getHttpServer())
          .patch(`/employee/${employee.id}`)
          .send({ factoryId: 999 })
          .expect(404);

        expect(response.body.message).toContain('Factory with ID "999" not found');
      });

      it('should return 404 when updating non-existent employee', async () => {
        const response = await request(app.getHttpServer())
          .patch('/employee/999')
          .send({ fullName: 'Updated Employee' })
          .expect(404);

        expect(response.body.message).toContain('Employee with ID "999" not found');
      });
    });

    describe('DELETE /employee/:id', () => {
      it('should delete an employee', async () => {
        const employee = await employeeRepository.save({
          fullName: 'Employee to Delete',
          position: 'Delete Position',
          factory: testFactory
        });

        await request(app.getHttpServer())
          .delete(`/employee/${employee.id}`)
          .expect(200);

        // Verify it's deleted
        const foundEmployee = await employeeRepository.findOne({ where: { id: employee.id } });
        expect(foundEmployee).toBeNull();
      });

      it('should return 404 when deleting non-existent employee', async () => {
        const response = await request(app.getHttpServer())
          .delete('/employee/999')
          .expect(404);

        expect(response.body.message).toContain('Employee with ID "999" not found');
      });
    });
  });

  describe('Complex E2E Scenarios', () => {
    it('should handle complete factory-employee workflow', async () => {
      // 1. Create a factory
      const factoryResponse = await request(app.getHttpServer())
        .post('/factory')
        .send({
          name: 'Workflow Factory',
          location: 'Workflow Location'
        })
        .expect(201);

      const factoryId = factoryResponse.body.id;

      // 2. Create employees for the factory
      const employee1Response = await request(app.getHttpServer())
        .post('/employee')
        .send({
          fullName: 'Alice Smith',
          position: 'Manager',
          factoryId
        })
        .expect(201);

      const employee2Response = await request(app.getHttpServer())
        .post('/employee')
        .send({
          fullName: 'Bob Johnson',
          position: 'Developer',
          factoryId
        })
        .expect(201);

      // 3. Verify employees are created with correct factory
      expect(employee1Response.body.factory.id).toBe(factoryId);
      expect(employee2Response.body.factory.id).toBe(factoryId);

      // 4. Get all employees and verify they belong to the factory
      const allEmployeesResponse = await request(app.getHttpServer())
        .get('/employee')
        .expect(200);

      expect(allEmployeesResponse.body).toHaveLength(2);
      allEmployeesResponse.body.forEach(employee => {
        expect(employee.factory.id).toBe(factoryId);
      });

      // 5. Update an employee's position
      const updatedEmployeeResponse = await request(app.getHttpServer())
        .patch(`/employee/${employee1Response.body.id}`)
        .send({ position: 'Senior Manager' })
        .expect(200);

      expect(updatedEmployeeResponse.body.position).toBe('Senior Manager');

      // 6. Create another factory and move an employee
      const newFactoryResponse = await request(app.getHttpServer())
        .post('/factory')
        .send({
          name: 'New Factory',
          location: 'New Location'
        })
        .expect(201);

      await request(app.getHttpServer())
        .patch(`/employee/${employee2Response.body.id}`)
        .send({ factoryId: newFactoryResponse.body.id })
        .expect(200);

      // 7. Verify the employee moved to the new factory
      const movedEmployeeResponse = await request(app.getHttpServer())
        .get(`/employee/${employee2Response.body.id}`)
        .expect(200);

      expect(movedEmployeeResponse.body.factory.id).toBe(newFactoryResponse.body.id);

      // 8. Delete an employee
      await request(app.getHttpServer())
        .delete(`/employee/${employee1Response.body.id}`)
        .expect(200);

      // 9. Verify only one employee remains
      const finalEmployeesResponse = await request(app.getHttpServer())
        .get('/employee')
        .expect(200);

      expect(finalEmployeesResponse.body).toHaveLength(1);
      expect(finalEmployeesResponse.body[0].id).toBe(employee2Response.body.id);
    });

    it('should handle cascade delete when factory is deleted', async () => {
      // Create factory and employee
      const factoryResponse = await request(app.getHttpServer())
        .post('/factory')
        .send({ name: 'Cascade Test Factory', location: 'Test Location' })
        .expect(201);

      const employeeResponse = await request(app.getHttpServer())
        .post('/employee')
        .send({
          fullName: 'Test Employee',
          position: 'Test Position',
          factoryId: factoryResponse.body.id
        })
        .expect(201);

      // Delete the factory
      await request(app.getHttpServer())
        .delete(`/factory/${factoryResponse.body.id}`)
        .expect(200);

      // Verify employee is also deleted (cascade)
      await request(app.getHttpServer())
        .get(`/employee/${employeeResponse.body.id}`)
        .expect(404);
    });
  });
});
