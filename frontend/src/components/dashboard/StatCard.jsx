import { motion, useReducedMotion } from "framer-motion";

function StatCard({ title, value = "—", description, icon: Icon, color = "brown", index = 0 }) {
  const reduceMotion = useReducedMotion();
  const tone = ["brown", "mauve", "rose", "green"].includes(color) ? color : "brown";

  return (
    <motion.article
      className="stat-card"
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.28, delay: reduceMotion ? 0 : index * 0.045 }}
      whileHover={reduceMotion ? undefined : { y: -2 }}
    >
      <div className="stat-topline">
        <div>
          <p className="stat-label">{title}</p>
          <p className="stat-value">{value ?? "—"}</p>
        </div>
        {Icon && (
          <div className={`stat-icon tone-${tone}`}>
            <Icon size={18} strokeWidth={1.8} />
          </div>
        )}
      </div>
      {description && <p className="stat-description">{description}</p>}
    </motion.article>
  );
}

export default StatCard;
