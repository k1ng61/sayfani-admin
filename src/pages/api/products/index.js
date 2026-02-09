import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import admin from "@/lib/firebaseAdmin"

export default async function handler(req, res) {
  const session = await getServerSession(req, res, authOptions)
  
  if (!session) {
    return res.status(401).json({ error: "Unauthorized" })
  }

  if (req.method === 'GET') {
    try {
      const snapshot = await admin.firestore().collection('products').get();
      const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.status(200).json(products);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch products" });
    }
  } else if (req.method === 'PATCH') {
    const { id, updates } = req.body;
    
    if (!id || !updates) {
      return res.status(400).json({ error: "Missing id or updates" });
    }

    try {
      await admin.firestore().collection('products').doc(id).update(updates);
      res.status(200).json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update product" });
    }
  } else {
    res.setHeader('Allow', ['GET', 'PATCH']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}

