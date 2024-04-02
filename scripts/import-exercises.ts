import { db } from "../server/db";
import { exercises } from "../shared/schema";
import fs from "fs";
import path from "path";

async function importExercises() {
  const exercisesDir = path.join(process.cwd(), "exercises");
  const files = fs.readdirSync(exercisesDir).filter(f => f.endsWith('.json'));
  
  console.log(`Found ${files.length} exercise JSON files`);
  
  let imported = 0;
  let skipped = 0;
  
  for (const file of files) {
    try {
      const content = fs.readFileSync(path.join(exercisesDir, file), 'utf-8');
      const data = JSON.parse(content);
      
      const name = data.name;
      const muscleGroup = data.primaryMuscles?.[0] || null;
      const equipment = data.equipment || null;
      const instructions = Array.isArray(data.instructions) 
        ? data.instructions.join('\n') 
        : data.instructions || null;
      
      const exerciseId = data.id;
      const thumbnailUrl = `/exercise-images/${exerciseId}/0.jpg`;
      const thumbnailUrl2 = `/exercise-images/${exerciseId}/1.jpg`;
      
      const imgDir = path.join(exercisesDir, exerciseId);
      const hasImages = fs.existsSync(path.join(imgDir, '0.jpg'));
      
      await db.insert(exercises).values({
        name,
        muscleGroup,
        equipment,
        thumbnailUrl: hasImages ? thumbnailUrl : null,
        thumbnailUrl2: hasImages ? thumbnailUrl2 : null,
        instructions,
        notes: data.level ? `Level: ${data.level}` : null,
        archived: false,
      });
      
      imported++;
      if (imported % 50 === 0) {
        console.log(`Imported ${imported} exercises...`);
      }
    } catch (err: any) {
      console.error(`Error importing ${file}: ${err.message}`);
      skipped++;
    }
  }
  
  console.log(`\nImport complete! Imported: ${imported}, Skipped: ${skipped}`);
  process.exit(0);
}

importExercises();
