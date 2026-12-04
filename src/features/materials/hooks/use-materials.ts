import { useEffect, useState } from 'react';

import {
  loadMaterials,
  subscribeMaterials,
  type MaterialFile,
} from '@/features/materials/lib/materials';

export function useMaterialLibrary(): { files: MaterialFile[]; loaded: boolean } {
  const [files, setFiles] = useState<MaterialFile[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      const next = await loadMaterials();
      if (!cancelled) {
        setFiles(next);
        setLoaded(true);
      }
    };

    void refresh();
    const unsubscribe = subscribeMaterials(() => {
      void refresh();
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  return { files, loaded };
}
