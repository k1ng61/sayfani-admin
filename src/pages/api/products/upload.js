import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import admin from "@/lib/firebaseAdmin"
import formidable from 'formidable'
import fs from 'fs'

export const config = {
  api: {
    bodyParser: false,
  },
}

export default async function handler(req, res) {
  const session = await getServerSession(req, res, authOptions)
  
  if (!session) {
    return res.status(401).json({ error: "Unauthorized" })
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).end(`Method ${req.method} Not Allowed`)
  }

  const form = formidable({
    keepExtensions: true,
    maxFileSize: 10 * 1024 * 1024, // 10MB
  })

  try {
    const [fields, files] = await form.parse(req)
    const productId = fields.productId?.[0]
    const file = files.file?.[0]
    
    // Check if main or addon image
    const isAddon = fields.isAddon?.[0] === 'true'

    if (!productId || !file) {
      return res.status(400).json({ error: "Missing productId or file" })
    }

    const bucket = admin.storage().bucket()
    const fileName = `products/${productId}/${Date.now()}-${file.originalFilename}`
    
    const [uploadedFile] = await bucket.upload(file.filepath, {
      destination: fileName,
      public: true,
      metadata: {
        contentType: file.mimetype,
      }
    })

    // Make the file publicly accessible
    await uploadedFile.makePublic();

    // Use the standard Google Cloud Storage public URL
    // This relies on GCS ACLs (set by makePublic) rather than Firebase Security Rules
    // This bypasses the need for a download token and avoids 403 errors from strict Firebase Rules
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${encodeURI(fileName)}`

    // Update Firestore
    const productRef = admin.firestore().collection('products').doc(productId)
    
    if (isAddon) {
       // Add to an array of images
       await productRef.update({
         images: admin.firestore.FieldValue.arrayUnion(publicUrl)
       })
    } else {
       // Set as main image
       await productRef.update({
         image: publicUrl
       })
    }

    // Clean up temp file
    fs.unlinkSync(file.filepath)

    res.status(200).json({ url: publicUrl })
  } catch (error) {
    console.error('Upload error:', error)
    res.status(500).json({ error: "Upload failed" })
  }
}

