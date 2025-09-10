# Test Suite Documentation

Bu loyiha uchun comprehensive test suite yaratildi. Quyida barcha test turlarini ishga tushirish va foydalanish bo'yicha to'liq qo'llanma.

## 🚀 Quick Start

### Barcha testlarni ishga tushirish
```bash
npm run test:comprehensive
```

### Alohida test turlarini ishga tushirish
```bash
# Unit tests
npm run test:unit-only

# Integration tests  
npm run test:integration-only

# E2E tests
npm run test:e2e-only

# Performance tests
npm run test:performance-only

# Security tests
npm run test:security-only
```

## 📋 Test Turlari

### 1. Unit Tests (Birlik Testlari)
**Maqsad**: Alohida komponentlarni izolyatsiya qilingan holda test qilish

**Fayllar**:
- `src/app.controller.spec.ts`
- `src/employee/employee.service.spec.ts`
- `src/employee/employee.controller.spec.ts`
- `src/factory/factory.service.spec.ts`
- `src/factory/factory.controller.spec.ts`

**Kengaytirilgan testlar**:
- `src/employee/employee.service.enhanced.spec.ts`
- `src/employee/employee.controller.enhanced.spec.ts`
- `src/factory/factory.service.enhanced.spec.ts`

**Ishga tushirish**:
```bash
npm test                    # Asosiy unit testlar
npm run test:enhanced      # Kengaytirilgan testlar
npm run test:cov           # Coverage bilan
```

### 2. Integration Tests (Integratsiya Testlari)
**Maqsad**: Komponentlar orasidagi o'zaro ta'sirni real database bilan test qilish

**Fayllar**:
- `test/integration/factory.integration.spec.ts`
- `test/integration/employee.integration.spec.ts`
- `test/integration/employee.integration.enhanced.spec.ts`

**Ishga tushirish**:
```bash
npm run test:integration
npm run test:integration:cov
```

### 3. E2E Tests (End-to-End Testlar)
**Maqsad**: To'liq application workflow'ini HTTP API orqali test qilish

**Fayllar**:
- `test/app.e2e-spec.ts`

**Ishga tushirish**:
```bash
npm run test:e2e
```

### 4. Performance Tests (Performance Testlari)
**Maqsad**: System performance va scalability'ni test qilish

**Fayllar**:
- `test/performance/performance.spec.ts`
- `test/performance/performance.enhanced.spec.ts`

**Ishga tushirish**:
```bash
npm run test:performance
```

### 5. Security Tests (Xavfsizlik Testlari)
**Maqsad**: Security vulnerabilities va data integrity'ni test qilish

**Fayllar**:
- `test/security/security-validation.spec.ts`

**Ishga tushirish**:
```bash
npm run test:security
```

## 🛠️ Test Utilities

### Test Helpers
**Asosiy helpers**: `test/helpers/test-helpers.ts`
- Factory va Employee yaratish
- Database tozalash
- Test data generation

**Kengaytirilgan helpers**: `test/helpers/advanced-test-helpers.ts`
- Performance monitoring
- Memory leak detection
- Concurrent operations
- Large dataset creation

### Foydalanish misoli:
```typescript
import { TestHelpers } from '../helpers/test-helpers';
import { AdvancedTestHelpers } from '../helpers/advanced-test-helpers';

// Asosiy test data yaratish
const factory = await TestHelpers.createTestFactory(factoryRepository);
const employee = await TestHelpers.createTestEmployee(employeeRepository, factory);

// Performance monitoring
const { result, executionTime } = await AdvancedTestHelpers.measureExecutionTime(
  async () => {
    return await service.someOperation();
  }
);
```

## 📊 Test Coverage

### Coverage hisobotini ko'rish
```bash
npm run test:cov                    # Unit test coverage
npm run test:integration:cov        # Integration test coverage
npm run test:all:cov               # Barcha coverage
```

### Coverage fayllar
- `coverage/` - Unit test coverage
- `coverage-integration/` - Integration test coverage

## 🔧 Test Konfiguratsiyasi

### Jest konfiguratsiyalari
- `jest` (package.json) - Unit tests
- `test/jest-integration.json` - Integration tests
- `test/jest-e2e.json` - E2E tests

### Database konfiguratsiyasi
- **Type**: SQLite in-memory
- **Entities**: Factory, Employee
- **Auto-sync**: true (test uchun)

## 📈 Performance Benchmarks

### Kutilayotgan natijalar
- **Factory Creation**: 100 factories < 5 seconds
- **Employee Creation**: 200 employees < 8 seconds
- **Large Query**: 500+ records < 2 seconds
- **Concurrent Operations**: 100 operations < 3 seconds
- **Memory Usage**: < 50MB increase for bulk operations

### Performance monitoring
```typescript
// Execution time measurement
const { result, executionTime } = await AdvancedTestHelpers.measureExecutionTime(operation);

// Memory leak detection
const leakTest = await AdvancedTestHelpers.detectMemoryLeaks(operation, 100);

// Concurrent operations
const { results, metrics } = await AdvancedTestHelpers.performConcurrentOperations(operations);
```

## 🔒 Security Testing

### Test qilinadigan vulnerabilities
1. **SQL Injection**: Malicious SQL queries
2. **XSS**: Cross-site scripting attempts
3. **Input Validation**: Edge cases va malformed data
4. **Data Integrity**: Concurrent modifications
5. **Error Disclosure**: Sensitive information leakage

### Security test misollari
```typescript
// SQL Injection test
const maliciousInput = "'; DROP TABLE factories; --";
const factory = await factoryService.create({ name: maliciousInput });

// XSS test
const xssPayload = '<script>alert("XSS")</script>';
const employee = await employeeService.create({ fullName: xssPayload });

// Input validation test
const edgeCases = [null, undefined, '', 'A'.repeat(10000)];
```

## 🚨 Troubleshooting

### Common Issues

1. **Test timeout**
```bash
# Timeout'ni oshirish
npm run test:performance -- --testTimeout=60000
```

2. **Memory issues**
```bash
# Node memory limit'ini oshirish
NODE_OPTIONS="--max-old-space-size=4096" npm test
```

3. **Database lock**
```bash
# Database'ni tozalash
rm -rf coverage/ coverage-integration/
```

4. **Port conflicts**
```bash
# E2E testlar uchun port o'zgartirish
PORT=3001 npm run test:e2e
```

### Debug mode
```bash
npm run test:debug
```

## 📝 Test Writing Guidelines

### Test nomi
```typescript
describe('EmployeeService', () => {
  it('should create employee with valid data', async () => {
    // Test implementation
  });
  
  it('should throw NotFoundException when employee not found', async () => {
    // Test implementation
  });
});
```

### Test structure
```typescript
it('should do something when condition', async () => {
  // Arrange - Test data setup
  const createDto = { name: 'Test', location: 'Test' };
  
  // Act - Execute operation
  const result = await service.create(createDto);
  
  // Assert - Verify results
  expect(result).toBeDefined();
  expect(result.name).toBe(createDto.name);
});
```

### Mock usage
```typescript
const mockRepository = {
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn()
};

beforeEach(() => {
  jest.clearAllMocks();
});
```

## 🔄 Continuous Integration

### GitHub Actions
```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm run test:comprehensive
```

### Test reports
- JSON format: `test-results.json`
- Coverage reports: `coverage/` directory
- Performance metrics: Console output

## 📚 Additional Resources

### Documentation
- [TEST_COMPREHENSIVE_DOCUMENTATION.md](./TEST_COMPREHENSIVE_DOCUMENTATION.md) - To'liq texnik dokumentatsiya
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [NestJS Testing](https://docs.nestjs.com/fundamentals/testing)

### Best Practices
1. Test isolation - har bir test mustaqil bo'lishi
2. Clear naming - test nomi aniq va tushunarli
3. Proper cleanup - har test dan keyin tozalash
4. Mock external dependencies - tashqi bog'liqliklarni mock qilish
5. Test edge cases - chetki holatlarni test qilish

## 🎯 Test Execution Examples

### Development workflow
```bash
# Development paytida
npm run test:watch

# Feature development
npm run test:unit-only
npm run test:integration-only

# Pre-commit
npm run test:all

# Pre-deployment
npm run test:comprehensive
```

### CI/CD pipeline
```bash
# Quick feedback
npm run test

# Full validation
npm run test:complete

# Performance validation
npm run test:performance-only

# Security validation
npm run test:security-only
```

## 📞 Support

Agar test'lar bilan bog'liq muammolar yuzaga kelsa:

1. **Documentation'ni o'qing**: TEST_COMPREHENSIVE_DOCUMENTATION.md
2. **Log'larni tekshiring**: test-results.json
3. **Debug mode'ni ishga tushiring**: npm run test:debug
4. **Issue yarating**: GitHub repository'da

---

**Eslatma**: Bu test suite doimiy ravishda yangilanadi va kengaytiriladi. Yangi feature'lar qo'shilganda tegishli testlarni ham qo'shish muhim.