import { boolToYesNo, yesNoToBool } from '../src/domain/codec';

describe('watch config codec', () => {
  it('maps yes/no to booleans and back', () => {
    expect(yesNoToBool('yes')).toBe(true);
    expect(yesNoToBool('no')).toBe(false);
    expect(boolToYesNo(true)).toBe('yes');
    expect(boolToYesNo(false)).toBe('no');
    expect(boolToYesNo(yesNoToBool('yes'))).toBe('yes');
    expect(boolToYesNo(yesNoToBool('no'))).toBe('no');
  });
});
