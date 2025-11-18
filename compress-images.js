const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execPromise = promisify(exec);

// Configuration
const CONFIG = {
  inputFolder: 'IMG',
  outputFolder: 'IMG_compressed',
  maxWidth: 1920,
  quality: 85,
  preserveOriginals: true
};

async function compressImages() {
  try {
    console.log('🖼️  Image Compression Tool\n');
    
    // Check if input folder exists
    try {
      await fs.access(CONFIG.inputFolder);
    } catch {
      console.error(`❌ Error: Folder "${CONFIG.inputFolder}" not found!`);
      return;
    }

    // Create output folder if preserving originals
    if (CONFIG.preserveOriginals) {
      await fs.mkdir(CONFIG.outputFolder, { recursive: true });
      console.log(`✅ Created output folder: ${CONFIG.outputFolder}`);
    }

    // Read all files from input folder
    const files = await fs.readdir(CONFIG.inputFolder);
    const imageFiles = files.filter(file => 
      /\.(jpg|jpeg|png|gif|webp)$/i.test(file)
    );

    if (imageFiles.length === 0) {
      console.log('❌ No image files found in IMG folder');
      return;
    }

    console.log(`📁 Found ${imageFiles.length} images to compress\n`);

    // Check if sharp is installed
    let sharp;
    try {
      sharp = require('sharp');
    } catch {
      console.log('📦 Installing sharp (image processing library)...');
      await execPromise('npm install sharp');
      sharp = require('sharp');
      console.log('✅ Sharp installed successfully\n');
    }

    // Process each image
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < imageFiles.length; i++) {
      const filename = imageFiles[i];
      const inputPath = path.join(CONFIG.inputFolder, filename);
      const outputPath = CONFIG.preserveOriginals 
        ? path.join(CONFIG.outputFolder, filename)
        : inputPath;

      try {
        const inputStats = await fs.stat(inputPath);
        const inputSize = inputStats.size;

        await sharp(inputPath)
          .resize(CONFIG.maxWidth, null, {
            fit: 'inside',
            withoutEnlargement: true
          })
          .jpeg({ quality: CONFIG.quality })
          .png({ quality: CONFIG.quality })
          .webp({ quality: CONFIG.quality })
          .toFile(outputPath + '.tmp');

        // Replace original with compressed version
        await fs.rename(outputPath + '.tmp', outputPath);

        const outputStats = await fs.stat(outputPath);
        const outputSize = outputStats.size;
        const reduction = ((1 - outputSize / inputSize) * 100).toFixed(1);

        console.log(`✅ [${i + 1}/${imageFiles.length}] ${filename}`);
        console.log(`   ${(inputSize / 1024).toFixed(1)}KB → ${(outputSize / 1024).toFixed(1)}KB (${reduction}% reduction)\n`);
        
        successCount++;
      } catch (error) {
        console.log(`❌ [${i + 1}/${imageFiles.length}] Failed: ${filename}`);
        console.log(`   Error: ${error.message}\n`);
        errorCount++;
      }
    }

    console.log('\n🎉 Compression Complete!');
    console.log(`✅ Success: ${successCount} images`);
    if (errorCount > 0) {
      console.log(`❌ Failed: ${errorCount} images`);
    }
    if (CONFIG.preserveOriginals) {
      console.log(`📁 Compressed images saved to: ${CONFIG.outputFolder}`);
    }

  } catch (error) {
    console.error('❌ An error occurred:', error.message);
  }
}

// Run the script
compressImages();