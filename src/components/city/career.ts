import { careerEntries } from '../../data/portfolioData';

const career = (id: string) => careerEntries.find((c) => c.id === id)!;

/** Office tower, ground floor first: each floor is a job, in the order I started them. */
export const FLOORS = ['btpn-syariah', 'venturo', 'syabab-dev', 'noxio', 'hospital-penawar'].map(career);
export const FLOOR_H = 1.75;

/** People I teach and lead: these belong to the classroom rather than the office. */
export const CLASSES = ['ruangguru', 'future-ai', 'dse-maliki'].map(career);

