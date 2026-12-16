import { YesNo } from '../types';

export const yesNoToBool = (value: YesNo): boolean => value === 'yes';

export const boolToYesNo = (value: boolean): YesNo => (value ? 'yes' : 'no');
