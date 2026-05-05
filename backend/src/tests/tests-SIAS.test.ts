import { validateCandidateData } from '../application/validator';

const mockCandidateCreate = jest.fn();
const mockCandidateUpdate = jest.fn();
const mockEducationSave = jest.fn().mockResolvedValue({});
const mockWorkExperienceSave = jest.fn().mockResolvedValue({});
const mockResumeSave = jest.fn().mockResolvedValue({});

jest.mock('@prisma/client', () => {
  const actualPrisma = jest.requireActual('@prisma/client');
  return {
    ...actualPrisma,
    PrismaClient: jest.fn(() => ({
      candidate: {
        create: mockCandidateCreate,
        update: mockCandidateUpdate,
      },
    })),
  };
});

jest.mock('../domain/models/Education', () => ({
  Education: jest.fn().mockImplementation(() => ({
    save: mockEducationSave,
  })),
}));

jest.mock('../domain/models/WorkExperience', () => ({
  WorkExperience: jest.fn().mockImplementation(() => ({
    save: mockWorkExperienceSave,
  })),
}));

jest.mock('../domain/models/Resume', () => ({
  Resume: jest.fn().mockImplementation(() => ({
    save: mockResumeSave,
  })),
}));

const { addCandidate } = require('../application/services/candidateService');
const { PrismaClient, Prisma } = require('@prisma/client');

describe('Recepción de datos del formulario', () => {
  test('happy path: valida datos completos de candidato sin errores', () => {
    // Arrange
    const candidateData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@example.com',
      phone: '612345678',
      address: 'Calle Falsa 123',
      educations: [
        {
          institution: 'Universidad X',
          title: 'Ingeniería',
          startDate: '2020-01-01',
          endDate: '2024-01-01',
        },
      ],
      workExperiences: [
        {
          company: 'Empresa Y',
          position: 'Desarrollador',
          description: 'Trabajo en proyectos web',
          startDate: '2024-02-01',
          endDate: '2025-02-01',
        },
      ],
      cv: {
        filePath: '/uploads/ana-perez.pdf',
        fileType: 'application/pdf',
      },
    };

    // Act
    const act = () => validateCandidateData(candidateData);

    // Assert
    expect(act).not.toThrow();
  });

  test('error: campo obligatorio vacío provoca fallo de validación', () => {
    // Arrange
    const candidateData = {
      firstName: '',
      lastName: 'Pérez',
      email: 'ana.perez@example.com',
    };

    // Act
    const act = () => validateCandidateData(candidateData);

    // Assert
    expect(act).toThrow('Invalid name');
  });

  test('error: email inválido causa excepción', () => {
    // Arrange
    const candidateData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@invalid',
    };

    // Act
    const act = () => validateCandidateData(candidateData);

    // Assert
    expect(act).toThrow('Invalid email');
  });

  test('error: longitud fuera de límites en lastName causa fallo', () => {
    // Arrange
    const candidateData = {
      firstName: 'Ana',
      lastName: 'P'.repeat(101),
      email: 'ana.perez@example.com',
    };

    // Act
    const act = () => validateCandidateData(candidateData);

    // Assert
    expect(act).toThrow('Invalid name');
  });

  test('error: tipo incorrecto de phone no válido causa excepción', () => {
    // Arrange
    const candidateData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@example.com',
      phone: '123456',
    };

    // Act
    const act = () => validateCandidateData(candidateData);

    // Assert
    expect(act).toThrow('Invalid phone');
  });

  test('error: rechaza valores que solo serían válidos con regex sin anclar', () => {
    const invalidCases = [
      {
        candidateData: {
          firstName: 'Ana',
          lastName: 'Pérez',
          email: 'user@test.com textoextra',
        },
        expectedError: 'Invalid email',
      },
      {
        candidateData: {
          firstName: 'Ana123',
          lastName: 'Pérez',
          email: 'ana.perez@example.com',
        },
        expectedError: 'Invalid name',
      },
      {
        candidateData: {
          firstName: 'Ana',
          lastName: 'Pérez',
          email: 'ana.perez@example.com',
          phone: '512345678',
        },
        expectedError: 'Invalid phone',
      },
      {
        candidateData: {
          firstName: 'Ana',
          lastName: 'Pérez',
          email: 'ana.perez@example.com',
          educations: [
            {
              institution: 'Universidad X',
              title: 'Ingeniería',
              startDate: '2024/01/01',
            },
          ],
        },
        expectedError: 'Invalid date',
      },
    ];

    invalidCases.forEach(({ candidateData, expectedError }) => {
      expect(() => validateCandidateData(candidateData)).toThrow(expectedError);
    });
  });

  test('límites exactos: firstName, lastName y address aceptan 100 caracteres', () => {
    expect(() =>
      validateCandidateData({
        firstName: 'A'.repeat(100),
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
      })
    ).not.toThrow();

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'P'.repeat(100),
        email: 'ana.perez@example.com',
      })
    ).not.toThrow();

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        address: 'A'.repeat(100),
      })
    ).not.toThrow();
  });

  test('límites exactos: firstName, lastName y address rechazan 101 caracteres', () => {
    expect(() =>
      validateCandidateData({
        firstName: 'A'.repeat(101),
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
      })
    ).toThrow('Invalid name');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'P'.repeat(101),
        email: 'ana.perez@example.com',
      })
    ).toThrow('Invalid name');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        address: 'A'.repeat(101),
      })
    ).toThrow('Invalid address');
  });

  test('campos opcionales undefined: candidato sin phone o sin address es válido', () => {
    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        address: 'Calle Falsa 123',
      })
    ).not.toThrow();

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        phone: '612345678',
      })
    ).not.toThrow();
  });

  test('educations: valida límites exactos de institution y title', () => {
    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        educations: [{ institution: '', title: 'Ingeniería', startDate: '2020-01-01' }],
      })
    ).toThrow('Invalid institution');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        educations: [{ institution: 'U'.repeat(101), title: 'Ingeniería', startDate: '2020-01-01' }],
      })
    ).toThrow('Invalid institution');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        educations: [{ institution: 'U'.repeat(100), title: 'Ingeniería', startDate: '2020-01-01' }],
      })
    ).not.toThrow();

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        educations: [{ institution: 'Universidad X', title: '', startDate: '2020-01-01' }],
      })
    ).toThrow('Invalid title');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        educations: [{ institution: 'Universidad X', title: 'T'.repeat(101), startDate: '2020-01-01' }],
      })
    ).toThrow('Invalid title');
  });

  test('workExperiences: valida límites exactos de company, position y description', () => {
    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        workExperiences: [{ company: '', position: 'Dev', startDate: '2020-01-01' }],
      })
    ).toThrow('Invalid company');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        workExperiences: [{ company: 'C'.repeat(101), position: 'Dev', startDate: '2020-01-01' }],
      })
    ).toThrow('Invalid company');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        workExperiences: [{ company: 'Empresa Y', position: '', startDate: '2020-01-01' }],
      })
    ).toThrow('Invalid position');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        workExperiences: [{ company: 'Empresa Y', position: 'P'.repeat(101), startDate: '2020-01-01' }],
      })
    ).toThrow('Invalid position');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        workExperiences: [
          { company: 'Empresa Y', position: 'Dev', description: 'D'.repeat(201), startDate: '2020-01-01' },
        ],
      })
    ).toThrow('Invalid description');
  });

  test('cv: rechaza datos incompletos y tipos incorrectos, y acepta null como ausencia de cv', () => {
    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        cv: { fileType: 'application/pdf' },
      })
    ).toThrow('Invalid CV data');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        cv: { filePath: 123, fileType: 'application/pdf' },
      })
    ).toThrow('Invalid CV data');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        cv: null,
      })
    ).not.toThrow();
  });

  test('regex sin anclar: rechaza sufijos extra en email, phone y fechas', () => {
    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'user@test.com extratext',
      })
    ).toThrow('Invalid email');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        phone: '6123456789',
      })
    ).toThrow('Invalid phone');

    expect(() =>
      validateCandidateData({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
        educations: [{ institution: 'Universidad X', title: 'Ingeniería', startDate: '2024-01-01extratext' }],
      })
    ).toThrow('Invalid date');
  });
});

describe('Guardado en base de datos', () => {
  beforeEach(() => {
    mockCandidateCreate.mockClear();
    mockCandidateUpdate.mockClear();
    mockEducationSave.mockClear();
    mockWorkExperienceSave.mockClear();
    mockResumeSave.mockClear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('inserción exitosa usa prisma.candidate.create y devuelve el candidato creado', async () => {
    // Arrange
    const candidateData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@example.com',
    };
    const savedCandidate = {
      id: 1,
      ...candidateData,
    };
    mockCandidateCreate.mockResolvedValue(savedCandidate);

    // Act
    const result = await addCandidate(candidateData);

    // Assert
    expect(mockCandidateCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
      }),
    });
    expect(result).toEqual(savedCandidate);
  });

  test('fallo de BD rechaza la promesa cuando prisma falla', async () => {
    // Arrange
    const candidateData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@example.com',
    };
    const prismaError = new Prisma.PrismaClientInitializationError('Connection failed', 'test-version');
    mockCandidateCreate.mockRejectedValue(prismaError);

    // Act / Assert
    await expect(addCandidate(candidateData)).rejects.toThrow(
      'No se pudo conectar con la base de datos. Por favor, asegúrese de que el servidor de base de datos esté en ejecución.'
    );
  });

  test('candidato duplicado falla con error específico de email único', async () => {
    // Arrange
    const candidateData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@example.com',
    };
    const uniqueError = new Error('Unique constraint failed');
    (uniqueError as any).code = 'P2002';
    mockCandidateCreate.mockRejectedValue(uniqueError);

    // Act / Assert
    await expect(addCandidate(candidateData)).rejects.toThrow('The email already exists in the database');
  });
});

describe('Pairwise - combinaciones de entrada', () => {
  const pairwiseCases = [
    [1, 'Ana', 'Pérez', 'ana.perez@example.com', '612345678', 'Calle Falsa 123', false],
    [2, 'Ana', '', 'ana.perez@invalid', '712345678', '', true],
    [3, 'Ana', 'L', 'user@', '123456', 'A'.repeat(101), true],
    [4, 'Ana', 'Apellido123', 'ana.perez@example.com ', '61234567890', 'Calle #1', true],
    [5, '', 'Pérez', 'ana.perez@invalid', '123456', 'Calle #1', true],
    [6, '', '', 'ana.perez@example.com ', '61234567890', 'Calle Falsa 123', true],
    [7, '', 'L', 'ana.perez@example.com', '712345678', 'A'.repeat(101), true],
    [8, '', 'Apellido123', 'user@', '612345678', '', true],
    [9, 'A', 'Pérez', 'user@', '61234567890', 'A'.repeat(101), true],
    [10, 'A', '', 'ana.perez@example.com ', '123456', 'Calle #1', true],
    [11, 'A', 'L', 'ana.perez@example.com ', '612345678', 'Calle Falsa 123', true],
    [12, 'A', 'Apellido123', 'ana.perez@invalid', '712345678', '', true],
    [13, 'Nombre123', 'Pérez', 'ana.perez@example.com ', '712345678', 'Calle #1', true],
    [14, 'Nombre123', '', 'user@', '612345678', 'Calle Falsa 123', true],
    [15, 'Nombre123', 'L', 'ana.perez@invalid', '123456', '', true],
    [16, 'Nombre123', 'Apellido123', 'ana.perez@example.com', '61234567890', 'A'.repeat(101), true],
  ];

  beforeEach(() => {
    mockCandidateCreate.mockClear();
    mockEducationSave.mockClear();
    mockWorkExperienceSave.mockClear();
    mockResumeSave.mockClear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it.each(pairwiseCases)(
    'pairwise caso %i: firstName=%s, lastName=%s, email=%s, phone=%s, address=%s',
    async (_case, firstName, lastName, email, phone, address, expectError) => {
      const candidateData = { firstName, lastName, email, phone, address };

      if (expectError) {
        await expect(addCandidate(candidateData)).rejects.toThrow();
      } else {
        mockCandidateCreate.mockResolvedValue({ id: 1, ...candidateData });
        const result = await addCandidate(candidateData);
        expect(result).toEqual({ id: 1, ...candidateData });
      }
    }
  );
});

describe('Contrato de API - comportamientos inferidos', () => {
  // EXPLICIT
  it('validateCandidateData rechaza educations inválida', () => {
    const candidateData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@example.com',
      educations: [
        {
          institution: '',
          title: 'Ingeniería',
          startDate: '2020-01-01',
        },
      ],
    };

    expect(() => validateCandidateData(candidateData)).toThrow('Invalid institution');
  });

  // EXPLICIT
  it('validateCandidateData rechaza workExperiences inválida', () => {
    const candidateData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@example.com',
      workExperiences: [
        {
          company: '',
          position: 'Desarrollador',
          startDate: '2020-01-01',
        },
      ],
    };

    expect(() => validateCandidateData(candidateData)).toThrow('Invalid company');
  });

  // EXPLICIT
  it('validateCandidateData rechaza cv inválido', () => {
    const candidateData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@example.com',
      cv: {
        filePath: 123,
        fileType: 'application/pdf',
      },
    };

    expect(() => validateCandidateData(candidateData)).toThrow('Invalid CV data');
  });

  // EXPLICIT
  it('addCandidate usa prisma.update cuando candidateData.id existe', async () => {
    const candidateData = {
      id: 7,
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@example.com',
    };
    const updatedCandidate = { ...candidateData };
    mockCandidateUpdate.mockResolvedValue(updatedCandidate);

    const result = await addCandidate(candidateData);

    expect(mockCandidateUpdate).toHaveBeenCalledWith({
      where: { id: 7 },
      data: expect.objectContaining({
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana.perez@example.com',
      }),
    });
    expect(result).toEqual(updatedCandidate);
  });

  // EXPLICIT
  it('addCandidate guarda educations, workExperiences y cv usando save()', async () => {
    const candidateData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@example.com',
      educations: [{ institution: 'Uni', title: 'Ing', startDate: '2020-01-01' }],
      workExperiences: [{ company: 'Corp', position: 'Dev', startDate: '2020-01-01' }],
      cv: { filePath: '/path/resume.pdf', fileType: 'application/pdf' },
    };
    mockCandidateCreate.mockResolvedValue({ id: 1, ...candidateData });

    const result = await addCandidate(candidateData);

    expect(mockEducationSave).toHaveBeenCalled();
    expect(mockWorkExperienceSave).toHaveBeenCalled();
    expect(mockResumeSave).toHaveBeenCalled();
    expect(result).toEqual({ id: 1, ...candidateData });
  });

  // EXPLICIT
  it('addCandidate rechaza antes de crear si la validación falla', async () => {
    const candidateData = {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana.perez@invalid',
    };

    await expect(addCandidate(candidateData)).rejects.toThrow('Error: Invalid email');
  });

  // INFERRED
  it('candidateController devuelve 400 si addCandidate rechaza con un valor no Error', async () => {
    jest.resetModules();
    jest.doMock('../application/services/candidateService', () => ({
      addCandidate: jest.fn().mockRejectedValue({ some: 'value' }),
    }));
    const { addCandidateController } = require('../presentation/controllers/candidateController');

    const req = { body: {} };
    const status = jest.fn().mockReturnThis();
    const json = jest.fn();
    const res = { status, json };

    await addCandidateController(req, res);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({ message: 'Error adding candidate', error: 'Unknown error' });
  });
});
