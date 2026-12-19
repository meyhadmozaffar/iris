import AsyncStorage from '@react-native-async-storage/async-storage';

import * as cipher from './cipher';
import { createStorage } from './repository';

export const { loadState, saveChanges, loadRecord, saveRecord, eraseData } = createStorage(AsyncStorage, cipher);
